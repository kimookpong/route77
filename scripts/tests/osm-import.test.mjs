import test from 'node:test';
import assert from 'node:assert/strict';
import { importOsm } from '../osm-import.mjs';
// Synthetic fixture solely for testing; not a real road or destination.
const fixture={elements:[
  {type:'node',id:1,lat:8.0,lon:99.0},
  {type:'node',id:2,lat:8.0,lon:99.01},
  {type:'node',id:3,lat:8.01,lon:99.01,tags:{amenity:'fuel',name:'Fixture Fuel'}},
  {type:'way',id:10,nodes:[1,2],tags:{highway:'primary',ref:'A; B'}},
  {type:'way',id:11,nodes:[2,3],tags:{highway:'secondary',oneway:'-1'}},
  {type:'way',id:12,nodes:[3,99],tags:{highway:'secondary'}},
  {type:'way',id:13,nodes:[1,3],tags:{highway:'service',access:'private'}},
]};
test('preserves coordinates, directed adjacency, references and scale',()=>{
  const graph=importOsm(fixture,{scale:1000});
  assert.equal(graph.nodes.length,3);
  assert.equal(graph.edges.length,3);
  assert.deepEqual(graph.edges[0].refs,['A','B']);
  assert.equal(graph.edges[2].from,3);
  assert.equal(graph.edges[2].to,2);
  assert.equal(graph.edges[0].lengthMeters/1000,graph.edges[0].gameLengthMeters);
  assert.ok(graph.edges[0].lengthMeters>1000);
  assert.equal(graph.places[0].kind,'fuel');
  assert.equal(graph.places[0].tambon,null);
  assert.equal(graph.warnings.length,1);
});
test('rejects empty data and invalid scale',()=>{
  assert.throws(()=>importOsm({elements:[]}));
  assert.throws(()=>importOsm(fixture,{scale:0}));
});
