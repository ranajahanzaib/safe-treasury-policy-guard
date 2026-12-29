# Recovery guide

Collect the existing Safe owner threshold for a CALL to the Safe itself.
Encode setGuard(address(0)) or setModuleGuard(address(0)). These exact
operations bypass spending caps and cooldowns on the owner path. Removing
the transaction guard leaves owner transactions unrestricted. Removing the
module guard leaves module transactions unrestricted. Review enabled modules
before either operation. Remove both only through separately reviewed
threshold-authorized transactions. Never submit automatically.

A broken or malicious guard may reject its own removal. Recovery is not
guaranteed. A compromised owner quorum can deliberately remove protection.
