# Module coverage

Module execution is disabled by default. Enable a module and its individual
asset permissions through separate threshold-authorized policy calls. Each
module asset cap applies alongside the treasury-wide asset cap and cooldown.
Modules cannot perform policy or Safe administration calls through the guard.

A transaction guard alone does not cover module execution. A module guard
alone does not cover owner execution. Removing either opens that route.
Existing approvals and external token operators may move assets without
calling either hook. A malicious token can misrepresent transfers.
