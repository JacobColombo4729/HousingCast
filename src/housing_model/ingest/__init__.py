"""Clean downloaded public records into tables the HousingCast model can count from.

Raw data, such as the building permits Arizona cities publish, arrive in each source's own
format and include records that are not relevant. The modules here read those downloaded files
and write tidy tables (for example, ADU permits per city and year in adu_permits.py, and homes
permitted by place, year and building type in census_permits.py).
Importing the package runs no code.
"""
