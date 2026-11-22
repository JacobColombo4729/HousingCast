"""A state's own evidence layered on top of the national cost engine (queue E8, D-154).

The national engine prices every county from national data (FHFA land values, Census declared costs,
lenders' values). Where a state has better local evidence, such as its county assessors' sales records,
the state pack (config/states/<abbr>.yaml, `cost_layer`) records a county value with its source, and
assemble.py uses it in place of the national figure; every other county and state keeps the national
formula. This module holds the arithmetic for turning local records into those values, tested by hand.
"""
from .baseline import percentile


def price_per_square_foot(sales, min_square_feet=3000, max_square_feet=15000, min_price=10000):
    """The price per square foot of land from sales of empty residential lots.

    Args:
        sales: Iterable of (price, lot square feet), already limited to arm's-length sales of single
            empty lots.
        min_square_feet: The smallest lot kept (a typical single-family lot).
        max_square_feet: The largest lot kept.
        min_price: Sales below this are dropped as nominal transfers.

    Returns:
        {"sales": count kept, "median", "p25", "p75"} in dollars per square foot, or None if no sale is kept.
    """
    rates = [p / s for p, s in sales
             if p is not None and s is not None and p >= min_price and min_square_feet <= s <= max_square_feet]
    if not rates:
        return None
    return {"sales": len(rates), "median": percentile(rates, 0.5), "p25": percentile(rates, 0.25),
            "p75": percentile(rates, 0.75)}


def lot_overrides(packs):
    """The county lot values per square foot that state packs set from local evidence.

    Args:
        packs: {state abbreviation: pack} as settings.load_pack returns them.

    Returns:
        {county FIPS: {"value", "low", "high", "source"}} from each pack's cost_layer.lot_value_per_square_foot.
    """
    out = {}
    for pack in packs.values():
        for fips, entry in ((pack.get("cost_layer") or {}).get("lot_value_per_square_foot") or {}).items():
            out[str(fips)] = entry
    return out
