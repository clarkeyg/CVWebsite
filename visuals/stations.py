"""Pack petrol station locations into static/images/stations.bin for the home page map.

    python3 visuals/stations.py all_priced_stations_v1.json

The input is the OptiFuelUK app's cached copy of the UK Government Fuel Finder data
(Open Government Licence v3.0). Each station becomes 5 bytes, sorted north to south:
x and y as 16-bit fractions of a Mercator box around the UK, then its E10 price rank
(0 cheapest, 254 dearest, 255 no E10 price). If the count or the date changes, change
the words on the home page too.
"""

import bisect
import json
import math
import os
import struct
import sys

WEST, EAST, SOUTH, NORTH = math.radians(-8.3), math.radians(1.9), 49.8, 61
mercator = lambda lat: math.log(math.tan(math.pi / 4 + math.radians(lat) / 2))
bottom, height = mercator(SOUTH), mercator(NORTH) - mercator(SOUTH)

with open(sys.argv[1], encoding="utf-8") as fh:
    data = json.load(fh)

rows = []
for entry in data:
    place = entry["station"]["location"]
    price = next((p["price"] for p in entry["prices"] if p["fuelType"] == "E10" and 100 < p["price"] < 250), None)
    if SOUTH < place["latitude"] < NORTH and -8.3 < place["longitude"] < 1.9:
        rows.append((place["latitude"], place["longitude"], price))
rows.sort(key=lambda row: -row[0])
prices = sorted(p for _, _, p in rows if p)

packed = bytearray()
for lat, lon, price in rows:
    x = (math.radians(lon) - WEST) / (EAST - WEST)
    y = 1 - (mercator(lat) - bottom) / height
    rank = 255 if price is None else round(254 * bisect.bisect_left(prices, price) / len(prices))
    packed += struct.pack("<HHB", round(x * 65535), round(y * 65535), rank)

target = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "static", "images", "stations.bin")
with open(target, "wb") as fh:
    fh.write(packed)
print("{} stations, {} bytes".format(len(rows), len(packed)))
