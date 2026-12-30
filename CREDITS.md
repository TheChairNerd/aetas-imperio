# Where everything comes from

Aetas Imperio is an original game. Its world, realms, maps, models, pictures, interface, music and voices were made for it. The
common names of units and buildings (Knight, Trebuchet, Town Center …) and the rules follow the classics of the genre; no file, picture,
sound or melody was taken from another game.

| What | Source | Licence |
|---|---|---|
| Buildings, ruins, scenery | Built from shapes by the code in `src/blocks` | Our own |
| Title street, ships, engines, the older set of finished buildings | Modelled by the scripts in `tools/art`, baked in Blender | Our own |
| People, riders, machines, ore | Drawn from our own words with Qwen-Image and Qwen-Image-Edit, made solid with TRELLIS.2, rigged and baked by `tools/art` | Our own; the models are Apache 2.0 and MIT |
| Bodies under the clothes | [Blender Studio Human Base Meshes](https://www.blender.org/download/demo-files/) | CC0 |
| Horses, camel, elephant, deer | [Mint free 3D models](https://mint.gg/free-3d-models), rigged and baked by `tools/art` | CC0 |
| Trees and bushes | Grown with our own tree generator, painted and lit by the scripts in `tools/art` | Our own |
| Surfaces of ground and buildings | [ambientCG](https://ambientcg.com), [Poly Haven](https://polyhaven.com), and our own pictures | CC0, our own |
| Bricks, slates, tiles, thatch, cobbles, setts, concrete, metal | Laid out by code, turned into photographs with Qwen-Image-Edit (`tools/art/skins`) | Our own; the model is Apache 2.0 |
| Smoke | Simulated by the scripts in `tools/art` | Our own |
| Music | Written in `src/audio/score.js`, played by instruments calculated in `tools/audio/instruments.py` | Our own |
| Sound effects | Calculated in `tools/audio/instruments.py` | Our own |
| Voices | Original lines (`tools/audio/people.py`, `people_later.py`) spoken by the preset voices of Qwen3-TTS. No real person's voice was copied | Apache 2.0 (the model) |
| Walls of the cliffs | Photographs made from our own words with Qwen-Image-Edit (`tools/art/crags`) | Our own; the model is Apache 2.0 |
| Frames of the interface | Built and photographed in Blender by `tools/art/frames.py` | Our own |
| Lettering | Alegreya, Alegreya Sans, IM Fell English SC, IBM Plex Sans, IBM Plex Mono | SIL Open Font License 1.1 |
| three.js, ws | npm | MIT |
