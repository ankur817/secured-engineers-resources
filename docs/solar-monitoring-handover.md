# Solar monitoring handover checklist

Use this checklist when an industrial or commercial plant changes from installation to operation, or when its maintenance provider changes. It records access and responsibilities. It is not a commissioning procedure or an instruction to change equipment settings.

Project / plant reference: __________  Platform: __________

Register revision: __________  Review date: __________

Prepared by role: __________  Accepted by role: __________

Keep the completed register in the project's controlled document system. Record roles and evidence references here; keep account identifiers, passwords, recovery codes and API credentials in the approved secure system. Do not put them in a public GitHub issue.

## Status and evidence

Use **Not started**, **Pending**, **Verified** or **Not applicable** for every check. A blank or an unknown value is unresolved. Mark a function Verified only after the nominated person has demonstrated it or the responsible reviewer has accepted the referenced evidence. Record a reason for Not applicable.

| Check | Status | Evidence reference / date | Responsible role | Open action / due date |
| --- | --- | --- | --- | --- |
| Owner sign-in and permissions | | | | |
| Recovery and administrator replacement | | | | |
| Data export and interpretation | | | | |
| Alarm routing and response | | | | |
| Connectivity and recurring services | | | | |
| Future provider-change procedure | | | | |

## 1. Owner access

- [ ] Identify the organisation responsible for the monitoring account and the role that administers it.
- [ ] Have the owner's nominated user sign in from their own account on their own device, using an approved access method.
- [ ] Record which functions were demonstrated: viewing records, exporting data, managing users and any other agreed function.
- [ ] Separate viewing or reporting access from permissions that can change equipment settings.
- [ ] Identify the role that adds users, replaces an unavailable administrator and removes access when a person leaves.
- [ ] Confirm the responsible organisation controls the recovery arrangements. Reference their secure storage location without copying credentials into the register.
- [ ] Record any function that is unavailable or needs another party's approval as an open item.

Permission names vary by platform, account type and installation. The [SolarEdge site-administration guide](https://knowledge-center.solaredge.com/sites/kc/files/se-monitoring-portal-site-admin.pdf) is one vendor reference for site access and user permissions. Use the current documentation for the plant's actual platform; this checklist does not imply that all platforms offer the same rights.

## 2. A usable data export

Agree the records required by the owner before testing the export. Do not assume a generation dashboard includes consumption or grid-exchange measurements.

| Dataset required | Available? | Sample start / end | Interval and units | Time zone | Retention / export limits | Evidence reference |
| --- | --- | --- | --- | --- | --- | --- |
| Generation readings | | | | | | |
| Equipment identifiers | | | | | | |
| Event / alarm history | | | | | | |
| Other agreed records | | | | | | |

- [ ] The owner's nominated user exports an agreed sample period and opens the resulting file independently.
- [ ] A reviewer can identify the plant and equipment to which the records relate.
- [ ] Units, timestamps, time zone and sampling interval are understood.
- [ ] Missing readings, estimated values and incomplete periods are identified where the platform exposes them; record any limitation.
- [ ] Retention, export limits and the responsibility for keeping an independent archive are agreed.
- [ ] Any required API is checked separately for availability, permissions, commercial terms and support. Do not assume it is included in portal access.

## 3. Alarms and missing data

- [ ] Record the roles receiving the agreed alerts and the role expected to investigate them.
- [ ] Agree escalation, coverage outside normal hours and how contact changes are maintained.
- [ ] Review the configured routing and use a supported test function where available. Do not introduce an electrical fault, interrupt equipment or change protection settings to test a notification.
- [ ] Identify the procedure for investigating a communications gap. Missing dashboard data alone does not prove that generation has stopped.
- [ ] Record the evidence accepted for the check and any alert type that remains untested.

## 4. Connectivity, subscriptions and support

| Service | Responsible organisation / role | Renewal or review date | Contract / support reference | Consequence of expiry confirmed? |
| --- | --- | --- | --- | --- |
| Internet connection or SIM plan | | | | |
| Monitoring portal subscription | | | | |
| Data export or integration service | | | | |
| Third-party monitoring service | | | | |

- [ ] Identify recurring costs and the person or role that checks renewal dates.
- [ ] Check service availability, retention and support against the actual agreements.
- [ ] Review equipment warranty and monitoring-service terms separately. One does not establish the duration or scope of the other.

## 5. A future provider change

- [ ] Locate the platform's documented transfer or access-change procedure and record its revision or retrieval date.
- [ ] Identify the approvals, support route and parties required by that procedure.
- [ ] Check which sites and assets would be affected; do not assume that changing one account affects only one plant.
- [ ] Confirm what happens to historical records, integrations, alarms and recurring services. Unknowns remain open items.
- [ ] Agree how incoming access will be checked and outgoing access removed after an authorised change.

Do not perform a live migration solely to complete this checklist. Transfer rights depend on the actual platform, account arrangements and contracts; this register does not establish legal ownership of a dataset.

## Closeout

| Open item | Required decision or evidence | Responsible role | Due date | Accepted resolution / date |
| --- | --- | --- | --- | --- |
| | | | | |

Acceptance decision and conditions: __________

Accepted by role / date: __________

For a machine-readable starting register, copy [solar-monitoring-register.json](../templates/solar-monitoring-register.json). Keep the completed version private.
