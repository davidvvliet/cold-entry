#!/bin/sh
# sh tools/test-kit.sh   his shotgun in a real mission, without a picture: key, shots, captured gun, laying down, picking up, saving, saves from before it, ducts
cd "$(dirname "$0")/.." && npx tsx tools/sim.ts m3_embassy --plan "import('$PWD/tools/test-kit.ts').then((m) => m.run(g, input))"
