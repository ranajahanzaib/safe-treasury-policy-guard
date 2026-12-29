# Gas benchmarks

Measured with Foundry 1.11.0, Solidity 0.8.39, optimizer 200 and via IR,
using testGasBenchmark in the local real Safe integration suite.

| Route                  | Unguarded | Guarded | Increment |
| ---------------------- | --------: | ------: | --------: |
| Owner native transfer  |    89,743 | 273,872 |   184,129 |
| Module native transfer |    42,616 | 252,447 |   209,831 |
| Owner ERC-20 transfer  |    88,410 | 273,179 |   184,769 |

These are nested call-frame measurements from a test, including storage
initialization and the test's warm/cold access pattern. They are not a
prediction of network transaction fees. Reproduce with
`forge test --match-test testGasBenchmark -vv`.
Run testGasTokenBenchmark for the ERC-20 measurement.
