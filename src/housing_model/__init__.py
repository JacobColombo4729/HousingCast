"""The HousingCast model: the Python code that turns public housing data into forecasts.

HousingCast estimates how many new homes a state could gain from pro-housing reforms, such as
allowing accessory dwelling units (ADUs: a second, smaller home on the same lot). This package
holds the model's Python code: the `ingest` subpackage, which reads downloaded records; `settings`,
which reads each state's settings and the shared assumptions; `baseline`, which projects each
county's permits under current law; and `proforma`, which works out whether one project pencils. Importing the
package runs no code.
"""
