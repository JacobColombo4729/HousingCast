# D17: Records requests for Phoenix, Tucson and Queen Creek

**Date:** November 9, 2026 · **Type:** draft requests · **Task:** A1 D17 (Arizona city ADU permit data) · **Status:** sent November 11, 2026 to all three cities; no city replied, and the requests were closed on December 5, 2026 without the data (D-171)

These three cities do not publish usable ADU permit histories (see [the D17 findings note](2026-11-09_D17_arizona_adu_permit_data.md)), so the data has to come through public records requests.

## How the requests are built

- **Legal basis:** Arizona Public Records Law, A.R.S. § 39-121 et seq. No particular format is required.
- **Non-commercial purpose stated,** which keeps fees down under A.R.S. § 39-121.03.
- **Same fields in all three,** matching what the cleaning rules in `src/housing_model/ingest/adu_permits.py` use, so replies can go straight into the pipeline: permit number, application and issue dates, permit type and work class, work description, status, final inspection and certificate of occupancy dates, square footage, and assessor parcel number (or another property ID).
- **No personal information requested.** Owner, applicant and contractor details and street addresses are not needed. The parcel number is only used to count each ADU project once.

## Before sending

- [ ] Fill in your name, email and phone.
- [ ] Set the fee threshold (the drafts use **$50** as a placeholder).
- [ ] Queen Creek's date range starts in **2010**, five years earlier than the others, to cover the years before its by-right rule. Change it to 2015 to keep all three the same.
- [ ] Send all three this week. Arizona law requires a "prompt" response but sets no fixed deadline, and data exports often take several weeks. Realistically these feed the Second-tier HB 2720 test (H3) rather than the Core.

---

## 1. City of Phoenix

**Submit via:** the City's online [Public Records Center](https://phoenix.gov/cityclerk/public-records). An account is required. It handles general records only; police, fire and court records go elsewhere. Alternatively, deliver in person to the City Clerk's Office, 200 W. Washington Street, or call (602) 262-6811 with questions.

> **Subject:** Public records request: accessory dwelling unit (ADU) permit data, 2015 to present
>
> To the City Clerk's Office,
>
> Under the Arizona Public Records Law (A.R.S. § 39-121 et seq.), I request the following records, preferably as an electronic export (CSV or Excel):
>
> 1. **Building permits for accessory dwelling units issued January 1, 2015 to the present.** This means permits whose work type, permit type or description indicates an accessory dwelling unit (ADU), guest house, guest quarters, casita, or a conversion of existing space into a dwelling unit. For each permit: permit number, application date, issue date, permit type and work class, work description, status, final inspection date, certificate of occupancy date (if any), square footage, and assessor parcel number (or another unique property ID). We do not need owner, applicant or contractor information, or street addresses.
> 2. **Certificates of occupancy issued for ADUs** over the same period, with permit number and date. (We understand about 398 ADU certificates of occupancy have been issued since 2024.)
> 3. **The ordinance adopted on September 6, 2023 allowing ADUs**: its ordinance number and effective date, and the zoning provisions on guest quarters and accessory dwellings in effect immediately before it.
>
> **Purpose:** non-commercial research. The records are for HousingCast, an open-source research tool for the Housing Data and Technology Innovation Challenge (administered by The Turnout, sponsored by Arnold Ventures), which estimates how state housing reforms such as HB 2720 affect housing production. Results will be published only as totals by city and year.
>
> If fees will exceed $50, please send an estimate before proceeding. If part of the request is unclear or burdensome, I'm happy to narrow it; items 1 and 2 matter most.
>
> Thank you,
> [Your name] · [Email] · [Phone]

---

## 2. City of Tucson

**Submit via:** email to the address on the City Clerk's public records page, in the body of the email or using the City's [fillable request form](https://www.tucsonaz.gov/files/sharedassets/public/v/1/clerks/documents/records/fillable_public_records_request_form.pdf). By mail: City Clerk's Office, P.O. Box 27210, Tucson, AZ 85726-7210. Phone: (520) 791-4213.

> **Subject:** Public records request: casita / ADU permit data, 2015 to present
>
> To the City Clerk's Office,
>
> Under the Arizona Public Records Law (A.R.S. § 39-121 et seq.), I request the following records, preferably as an electronic export (CSV or Excel):
>
> 1. **Residential permits for accessory dwelling units ("casitas") issued January 1, 2015 to the present,** from both the City's current permitting system and the system it replaced. This means permits in the "Residential ADU – Casitas" work class, and earlier permits whose type or description indicates an ADU, casita, guest house or guest quarters. For each permit: permit number, application date, issue date, permit type and work class, work description, status, completion date, certificate of occupancy date (if any), square footage, and assessor parcel number (or another unique property ID). We do not need owner, applicant or contractor information, or street addresses.
> 2. **Annual counts of casita/ADU permits issued in 2022, 2023, 2024 and 2025,** if the City has already compiled them (for example, for its Year in Review reports, which list 28 for 2023), and the permit figures presented in the ADU one-year review to Mayor and Council on March 7, 2023.
>
> **Purpose:** non-commercial research. The records are for HousingCast, an open-source research tool for the Housing Data and Technology Innovation Challenge (administered by The Turnout, sponsored by Arnold Ventures), which estimates how state housing reforms such as HB 2720 affect housing production. Tucson's 2021 casita ordinance is one of the few Arizona ADU reforms that predate HB 2720, so it is especially valuable evidence. Results will be published only as totals by city and year.
>
> If fees will exceed $50, please send an estimate before proceeding. If item 1 is burdensome, the compiled counts in item 2 alone would still be very helpful.
>
> Thank you,
> [Your name] · [Email] · [Phone]

---

## 3. Town of Queen Creek

**Submit via:** the Town's [public records request portal](https://www.queencreekaz.gov/government/town-clerk/public-records-requests) (general records). Questions: the address on the City Clerk's public records page.

> **Subject:** Public records request: accessory dwelling unit / casita permit data
>
> To the Town Clerk,
>
> Under the Arizona Public Records Law (A.R.S. § 39-121 et seq.), I request the following records, preferably as an electronic export (CSV or Excel):
>
> 1. **Building permits for accessory dwelling units issued January 1, 2010 to the present.** This means permits whose type or description indicates an ADU, casita, guest house or guest quarters, or a conversion of existing space into a dwelling unit. For each permit: permit number, application date, issue date, permit type, work description, status, final inspection date, certificate of occupancy date (if any), square footage, and assessor parcel number (or another unique property ID). We do not need owner, applicant or contractor information, or street addresses.
> 2. **The data behind the Town's figure of more than 800 ADUs since 2015,** reported in the Arizona Republic in February 2026, or any summary of ADU permits by year the Town has compiled.
> 3. **The ordinance or code amendment under which ADUs became allowed by right** (we understand around 2015): its number, adoption date and effective date.
>
> **Purpose:** non-commercial research. The records are for HousingCast, an open-source research tool for the Housing Data and Technology Innovation Challenge (administered by The Turnout, sponsored by Arnold Ventures), which estimates how state housing reforms such as HB 2720 affect housing production. Queen Creek's long experience with by-right ADUs makes it one of the most informative places in Arizona. Results will be published only as totals by city and year.
>
> If fees will exceed $50, please send an estimate before proceeding. I'm happy to narrow the request if needed; the yearly summary in item 2 would already help a great deal.
>
> Thank you,
> [Your name] · [Email] · [Phone]

---

## Tracking

| City | Sent | Request number | Follow up | Received |
|---|---|---|---|---|
| Phoenix | 2026-11-11 (Public Records Center, Planning and Development) | | 2026-11-25 | |
| Tucson | 2026-11-11 | | 2026-11-25 | |
| Queen Creek | 2026-11-11 | | 2026-11-25 | |

Record the date, the city's request number and a follow-up date (about two weeks after sending) here. Do not record personal names or contact details: this file is in a repository that becomes public.

## Sources

- [City of Phoenix: Public Records](https://phoenix.gov/cityclerk/public-records)
- [City of Tucson: Request for Public Records](https://www.tucsonaz.gov/Departments/Clerks/Public-Records)
- [City of Tucson: fillable request form](https://www.tucsonaz.gov/files/sharedassets/public/v/1/clerks/documents/records/fillable_public_records_request_form.pdf)
- [Town of Queen Creek: Public Records Request](https://www.queencreekaz.gov/government/town-clerk/public-records-requests)
