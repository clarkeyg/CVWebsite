# Home page visuals

Source for the pictures in `static/images/home/`. Nothing here is served or needed to run the site.

- `clouds.html`, `sensor.html`: WebGL shaders. Open in Chrome; the settings are in the address.
- `junction.js`: a three.js scene. Bundle with esbuild (`npm i three esbuild`) and load from a page with an empty body.
- `frame.html`: shows a photo as is, or with `raw=1`, the way an uncalibrated sensor would give it.
- `stations.py`: packs petrol station data into `static/images/stations.bin`.

| Picture | Settings |
| --- | --- |
| `dawn` | `clouds.html?w=2560&h=1440&seed=11&cy=2.7&az=.54&pitch=.17` |
| `dawn-tall` | `clouds.html?w=1080&h=1920&seed=11&cy=2.7&az=.12&fov=1.25&pitch=.20` |
| `dawn-front`, `dawn-front-tall` | as the two above, with `layer=clouds` |
| `dawn-near` | `clouds.html?w=2560&h=1100&layer=near&seed=52&cy=2.35&az=.36&fov=.75&pitch=-.10&cover=.25` |
| `aloft` | `clouds.html?w=2560&h=1440&seed=21&cy=4.2&az=.9&el=.2&pitch=-.10&expo=.9` |
| `aloft-tall` | as `aloft`, with `w=1080&h=1920&pitch=-.05&fov=1.2` |
| `night` | `clouds.html?w=2560&h=1440&mood=night&seed=5&pitch=.14&expo=.92` |
| `night-tall` | as `night`, with `w=1080&h=1920&pitch=.16&fov=1.25` |
| `cloud-a` | `clouds.html?w=1800&h=1100&layer=puff&seed=4&cy=0&pitch=0&az=.9&el=.5&fov=.72` |
| `cloud-b` | as `cloud-a`, with `seed=17&az=-.7&el=.6` |
| `frame`, `frame-raw` | `frame.html` over `clouds.html?w=1920&h=1080&seed=57&cy=2.5&az=-.45&pitch=.06&cover=.3` |
| `sensor` | `sensor.html?w=2240&h=1260&y=4.2&z=12&x=-3&lx=7&lz=-3&foc=14&ap=.34&ph=3.4&fog=.02` |
| `junction` | `junction.js?w=2240&h=1260&x=-30&lx=-7&z=48&y=40&lz=2&fov=40` |
