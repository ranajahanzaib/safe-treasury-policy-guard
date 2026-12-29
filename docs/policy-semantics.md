# Policy semantics

Native ETH is address zero. All amounts are unsigned integer base units.
Asset enablement is explicit. A zero transaction or daily cap permits only
zero nominal amount. A zero cooldown permits immediate subsequent spending.
Recipient caps are optional and expressed in raw asset base units. A single
recipient cap applies across assets, so use uncapped recipients for assets
with different decimal scales unless the same raw cap is intended.

Windows are floor(block.timestamp / 86400), aligned to UTC. Spending is
shared by owner and permitted module routes. Cooldowns begin at the last
successful Safe execution for that asset. Equality at the deadline is allowed.
A policy change preserves usage and the last spending timestamp.

Before execution the guard reserves capacity and acquires a shared lock.
After success it records the timestamp. After a reported failure it releases
the reservation. A revert rolls back the entire call and reservation.
A token returning false without reverting still counts as Safe success.
Amounts are nominal authorizations and do not establish balance changes.
No token calls are made by the guard to infer success.
