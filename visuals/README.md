# Home page visuals

Source for the pictures in `static/images/home/`. Nothing here is served or needed to run the site.

- `clouds.html`, `sensor.html`: WebGL shaders. Open in Chrome; the settings are in the address.
- `aircraft.js`, `junction.js`: three.js scenes. Bundle with esbuild (`npm i three esbuild`) and load from a page with an empty body.
- `frame.html`: combines a sky and an aircraft into one photo, with or without the "uncalibrated" look.
- `stations.py`: packs petrol station data into `static/images/stations.bin`.

| Picture | Settings |
| --- | --- |
| `dawn` | `clouds.html?w=2560&h=1440&seed=11&cy=2.7&az=.36&pitch=.17` |
| `dawn-tall` | `clouds.html?w=1080&h=1920&seed=11&cy=2.7&az=.10&fov=1.25&pitch=.20` |
| `dawn-near` | `clouds.html?w=2560&h=1100&layer=near&seed=52&cy=2.35&az=.36&fov=.75&pitch=-.10&cover=.25` |
| `aloft` | `clouds.html?w=2560&h=1440&seed=21&cy=4.2&az=.9&el=.2&pitch=-.10&expo=.9` |
| `aloft-tall` | as `aloft`, with `w=1080&h=1920&pitch=-.05&fov=1.2` |
| `night` | `clouds.html?w=2560&h=1440&mood=night&seed=5&pitch=.14&expo=.92` |
| `night-tall` | as `night`, with `w=1080&h=1920&pitch=.16&fov=1.25` |
| `sensor` | `sensor.html?w=2240&h=1260&y=4.2&z=12&x=-3&lx=7&lz=-3&foc=14&ap=.34&ph=3.4&fog=.02` |
| `junction` | `junction.js?w=2240&h=1260&x=-30&lx=-7&z=48&y=40&lz=2&fov=40` |
| `aircraft-climb` | `aircraft.js?w=2200&h=1300&yaw=2.12&ce=-.03&nose=-.10&roll=-.20&az=.75&el=.22&d=62&lamp=1.4&fill=1.25&envi=1.3` |
| `aircraft-cruise` | `aircraft.js?w=2200&h=1300&yaw=.62&ce=.12&nose=.03&roll=.12&az=2.3&el=.35&d=58&tx=-3&lamp=1.2` |
| `aircraft-night` | `aircraft.js?w=1200&h=700&mood=night&yaw=2.5&ce=.02&nose=-.05&roll=-.08&d=74&lamp=4&fill=.35&envi=.12&sun=.8` |

The aircraft is lit by `env-dawn.webp`, made with `clouds.html?w=2048&h=1024&equi=1&cy=4.6&seed=11&az=.5&el=.12`.
