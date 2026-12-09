"""Reads the model's settings: each state's pack and the shared assumptions, checked before use.

HousingCast is built for any state (decision log D-111). Everything that differs between states, such
as the state's housing law, which reforms to simulate and what local data exists, lives in a state pack
in config/states/ (Arizona is AZ.yaml; every other state uses DEFAULT.yaml, national data alone). Every number the model assumes, such as the
$50,000 fee per home or the cost of a parking space, lives once in config/parameters.yaml. The model
code itself holds no state names and no assumed numbers, so adding a state means adding a file, not
changing code.

This module loads those files and checks them, so a mistake in a setting stops the run with a clear
message instead of producing a wrong number.
"""

import hashlib
import os

import yaml

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
STATES = os.path.join(ROOT, "config", "states")
EVENTS = os.path.join(ROOT, "config", "reform_events.yaml")
PARAMETERS = os.path.join(ROOT, "config", "parameters.yaml")

# Every state pack has these sections (config/states/TEMPLATE.yaml describes each one).
PACK_SECTIONS = ("state", "forecast", "geography", "current_law", "future_law", "reforms", "status")
# How sure we are of each assumed number, from measured to not yet known.
LABELS = ("Observed", "Estimated", "Assumed", "To source")


class SettingsError(ValueError):
    """A state pack or the assumptions file is incomplete or inconsistent."""


def available_states():
    """List the abbreviations of every state that has a pack (the template is not a state)."""
    return sorted(name[:-5] for name in os.listdir(STATES) if name.endswith(".yaml") and name not in ("TEMPLATE.yaml", "DEFAULT.yaml"))


def load_pack(abbr):
    """Load a state's pack, or a rough one if its current housing laws have not been added yet.

    Args:
        abbr: The state's two-letter abbreviation.

    Returns:
        The pack as a dictionary; a rough pack (config/states/DEFAULT.yaml with the state's name and
        codes) has "rough": True.
    """
    if abbr in available_states():
        return load_state(abbr)
    from housing_model.ingest.census_geography import STATES as ALL
    with open(os.path.join(STATES, "DEFAULT.yaml"), encoding="utf-8") as source:
        pack = yaml.safe_load(source)
    fips, name = ALL[abbr]
    return {"state": {"name": name, "abbr": abbr, "fips": fips}, **pack, "rough": True}


def states_in_scope():
    """The states the model runs for: those with a pack, or every state when HOUSINGCAST_STATES says so.

    HOUSINGCAST_STATES may be "all" (every state and DC) or a comma-separated list of abbreviations;
    unset, only states with a pack run (fast enough for the notebooks and tests).
    """
    from housing_model.ingest.census_geography import STATES as ALL
    chosen = os.environ.get("HOUSINGCAST_STATES", "").strip()
    if not chosen:
        return available_states()
    return sorted(ALL) if chosen == "all" else [a.strip() for a in chosen.split(",") if a.strip() in ALL]


def load_state(abbr):
    """Load one state's pack and check it.

    Args:
        abbr: The state's two-letter abbreviation, such as "AZ".

    Returns:
        The pack as a dictionary.

    Raises:
        SettingsError: If a section is missing, the file names a different state, or the pack refers
            to a law that is not in config/reform_events.yaml.
    """
    with open(os.path.join(STATES, f"{abbr}.yaml"), encoding="utf-8") as source:
        pack = yaml.safe_load(source) or {}
    missing = [section for section in PACK_SECTIONS if section not in pack]
    if missing:
        raise SettingsError(f"{abbr}.yaml is missing: {', '.join(missing)}")
    if pack["state"].get("abbr") != abbr:
        raise SettingsError(f"{abbr}.yaml describes {pack['state'].get('abbr')!r}, not {abbr}")
    # Every law the pack says is in force must be described, with its citation, in the events table.
    known = {event["id"] for event in load_events()}
    unknown = [law for law in pack["current_law"] + pack["future_law"] if law not in known]
    if unknown:
        raise SettingsError(f"{abbr}.yaml refers to laws not in reform_events.yaml: {', '.join(unknown)}")
    return pack


def load_events():
    """Return the list of reform events (laws, with dates and citations) from config/reform_events.yaml."""
    with open(EVENTS, encoding="utf-8") as source:
        return (yaml.safe_load(source) or {}).get("events") or []


def load_methods(path=PARAMETERS):
    """Load the method settings from config/parameters.yaml: which versions of each method are tried.

    Returns:
        The "methods" section, such as {"baseline": {"method": {...}, "candidates": [...], "trend_cap": 0.15, ...}}.

    Raises:
        SettingsError: If the baseline section or its candidates are missing.
    """
    with open(path, encoding="utf-8") as source:
        methods = (yaml.safe_load(source) or {}).get("methods") or {}
    baseline = methods.get("baseline") or {}
    for field in ("method", "candidates", "trend_cap", "first_origin"):
        if field not in baseline:
            raise SettingsError(f"parameters.yaml methods.baseline has no {field}")
    return methods


def load_parameters(path=PARAMETERS):
    """Load the shared assumptions and check each one is complete.

    Every assumption needs a unit, a label saying how sure we are, and a source or reason. A value
    still to be sourced must be labelled "To source" and left empty, so nothing unsourced is used by
    accident; a known value must sit inside its own range.

    Returns:
        A dictionary from each assumption's name to its entry.

    Raises:
        SettingsError: Listing every problem found, not just the first.
    """
    with open(path, encoding="utf-8") as source:
        parameters = (yaml.safe_load(source) or {}).get("parameters") or {}
    problems = []
    for name, entry in parameters.items():
        for field in ("value", "low", "high", "unit", "label", "source", "why"):
            if field not in entry:
                problems.append(f"{name}: no {field}")
        label, value = entry.get("label"), entry.get("value")
        if label not in LABELS:
            problems.append(f"{name}: label {label!r} is not one of {list(LABELS)}")
        if (value is None) != (label == "To source"):
            problems.append(f"{name}: only an assumption labelled 'To source' may have no value")
        if value is not None and not entry.get("source"):
            problems.append(f"{name}: a value needs a source")
        if value is not None and None not in (entry.get("low"), entry.get("high")):
            if not entry["low"] <= value <= entry["high"]:
                problems.append(f"{name}: value {value} is outside its range {entry['low']} to {entry['high']}")
    if problems:
        raise SettingsError("; ".join(problems))
    return parameters


# Files in config/ the model never reads, so editing them leaves the model's version alone: the Audit's test
# list, the agent schedule, the locked-file and template checks, and the pre-registered tests' written record.
REPOSITORY_ONLY = ("agent_schedule.yaml", "audit.yaml", "locked_files.yaml", "template_manifest.yaml", "preregistration.yaml")


def model_version():
    """A short fingerprint of the model's code and settings, printed at the top of every notebook.

    It is a hash of every file in src/housing_model/ and config/ except the files that only run the
    repository (REPOSITORY_ONLY: the Audit's test list, the agent schedule, the locked-file and template
    checks, the pre-registration record), so it changes whenever the model or an assumption changes and stays the same otherwise, on any
    machine. tests/test_notebooks.py compares the
    version a notebook printed when it was last run with the current one, to list notebooks whose saved
    outputs come from an older model.

    Returns:
        Twelve hexadecimal characters.
    """
    digest = hashlib.sha256()
    for folder in (os.path.join(ROOT, "src", "housing_model"), os.path.join(ROOT, "config")):
        for base, _, files in sorted(os.walk(folder)):
            for name in sorted(files):
                if name.endswith((".py", ".yaml")) and name not in REPOSITORY_ONLY:
                    path = os.path.join(base, name)
                    digest.update(os.path.relpath(path, ROOT).replace(os.sep, "/").encode())
                    with open(path, "rb") as f:
                        digest.update(f.read().replace(b"\r\n", b"\n"))
    return digest.hexdigest()[:12]
