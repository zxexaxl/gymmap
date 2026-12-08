# HYROX expiry recovery

The last pre-expiry monitor (2026-11-24, run 45394233453) recorded 82 facilities, all URGENT, zero missing Finder listings and zero monitor errors. The current public list returns zero. The publication views require both current discipline and affiliation evidence; historical monitoring results do not renew either.

This branch adds a read-only recovery workflow using that exact trusted previous report. It checks the current public baseline and re-observes all 82 historical identities through the existing Finder and facility monitor, retaining the old expiry timestamps. The standard live monitor now rejects an empty baseline. A zero baseline is not a healthy result.

The prior artifact expires on 2026-12-24. Save the reviewed recovery output before then. The workflow has only read-only public database access and does not update the database. It must not be treated as a publication packet. Review each fresh observation, check current privileged database rows and exact identity/evidence relationships, then prepare guarded reconfirmation operations for the accepted subset. Preserve old evidence, do not extend claims for equipment or capability without independent support, and leave ambiguous facilities on hold. Follow the existing human gate and verify public counts after committed writes.

Long-term: retain an authoritative inventory of reviewed identities independent of the expiring public views, and alert operators on inventory shrinkage, approaching expiry, disabled monitoring or failed runs. The present patch does not automate approvals or change production freshness horizons.
