"""Extract a small connected sample from FlyWire proofread_connections_783.feather.

Usage: python extract-flywire.py file.feather > ecosystem/flywire.json
Requires pyarrow. IDs are serialized as strings to preserve 64-bit precision.
"""
import collections
import json
import sys
import pyarrow as pa

reader = pa.ipc.open_file(pa.memory_map(sys.argv[1]))
edges = []
neighbors = collections.defaultdict(list)
for i in range(4):
    for row in reader.get_batch(i).to_pylist():
        if row['syn_count'] < 5 or row['neuropil'] != 'AVLP_R':
            continue
        if row['ach_avg'] is None or row['gaba_avg'] is None:
            continue
        pre, post = str(row['pre_pt_root_id']), str(row['post_pt_root_id'])
        weight = row['syn_count']
        neighbors[pre].append((weight, post))
        neighbors[post].append((weight, pre))
        edges.append((pre, post, weight, round(row['ach_avg']-row['gaba_avg'], 5)))
seed = max(neighbors, key=lambda cell: len(neighbors[cell]))
queue = collections.deque([seed])
cells = []
while queue and len(cells) < 48:
    cell = queue.popleft()
    if cell in cells:
        continue
    cells.append(cell)
    queue.extend(partner for _,partner in sorted(neighbors[cell], reverse=True))
selected = [[cells.index(a), cells.index(b), count, sign] for a,b,count,sign in edges if a in cells and b in cells]
json.dump(dict(release=783, region='AVLP_R', cells=cells, edges=selected, source='https://doi.org/10.5281/zenodo.10676866'),sys.stdout,allow_nan=False)
