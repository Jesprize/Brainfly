"""Run with pyarrow and the official v1.0 annotation and weight Feather files.

python scripts/extract-flight.py annotations.feather weights.feather > app/flight-data.json
"""
import json
import sys
import pyarrow as pa
import pyarrow.compute as pc
import pyarrow.feather as feather

fields = ['bodyId', 'instance', 'type', 'somaSide']
annotations = feather.read_table(sys.argv[1], columns=fields).to_pylist()
cells = {row['bodyId']: row for row in annotations}
outputs = [row for row in annotations if row['type'] and row['type'].startswith('DNg02_') and row['somaSide'] in ('L', 'R')]
ids = pa.array([row['bodyId'] for row in outputs])
incoming = {key: [] for key in ids.to_pylist()}
reader = pa.ipc.open_file(pa.memory_map(sys.argv[2]))
for index in range(reader.num_record_batches):
    batch = reader.get_batch(index)
    for edge in batch.filter(pc.is_in(batch['body_post'], value_set=ids)).to_pylist():
        source = cells.get(edge['body_pre'])
        if source and source['type'] and source['somaSide'] in ('L','R'):
            incoming[edge['body_post']].append(edge)

edges = []
for partners in incoming.values():
    edges.extend(sorted(partners, key=lambda e: (-e['weight'], e['body_pre']))[:8])
used = sorted({e[k] for e in edges for k in ('body_pre', 'body_post')})
assert edges and all(incoming[o['bodyId']] for o in outputs)
base = 'https://storage.googleapis.com/flyem-male-cns/v1.0/connectome-data/flat-connectome/'
json.dump(dict(dataset='MaleCNS v1.0', source='https://male-cns.janelia.org/download/',
               files=[base+s+'-male-cns-v1.0-minconf-0.5.feather' for s in ['body-annotations','connectome-weights']],
               license='CC BY 4.0', outputs=ids.to_pylist(), cells=[cells[i] for i in used], edges=edges), sys.stdout, indent=1)
