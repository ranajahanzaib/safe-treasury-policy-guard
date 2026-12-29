# Safe integration

The tagged Safe v1.5.0 GuardManager and ModuleManager define the imported
interfaces. Safe checks owner signatures before checkTransaction. It caches
the guard address, executes the call, handles any refund, and invokes the
cached guard's checkAfterExecution. When both safeTxGas and gasPrice are zero,
an unsuccessful call reverts the outer transaction. With nonzero safeTxGas,
a failed inner call can return false and invoke the after hook. Nonzero
gasPrice is forbidden by this guard.

Module execution checks module membership, calls the module pre-hook,
executes, and calls the cached module post-hook with the returned hash.
The same guard instance implements both interfaces and ERC-165.
Install the module guard first and transaction guard second through owner
threshold self-calls. Verify both storage slots afterward. Policy changes
must be Safe transactions targeting the guard while its owner hook is active.
They cannot be made directly by a deployer or module.

Storage slots are defined in the tagged source and read through RPC.
The dashboard's address matching does not authenticate arbitrary bytecode.
Verify the proxy singleton, factory, guard source and runtime independently.
Older Safe versions lack this module guard coverage.
