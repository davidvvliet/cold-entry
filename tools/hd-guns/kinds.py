"""Finishes of the guards' guns, their rounded edges in millimetres, and which guns share a sheet."""
EDGE = dict(park=.45, cover=.5, stamp=.5, steel=.4, carrier=.35, under=.3, ribmag=.4, magcap=.4, smgmag=.4, agmag=.8, bake=.9, bake2=.9, poly=.8, polyg=.9, plastic=.7, rib=.7, wood=1.0, wood2=1.0, beech=1.0, blue=.35, alloy=.5, knurl=.2, shell=.15, slug=.1, nickel=.5, can=.45, walnut=1.0, rubber=1.2, brass=.15, hull=.2, dark=.2, bead=.2, leather=.5)
KINDS = list(EDGE)
SETS = dict(ak=['akms', 'aks74u'], west=['mp5', 'uzi'], smg=['skorpion', 'p1'])     # grouped by who carries what in src/missions: no mission but the embassy needs all three sheets
ORDER = ['akms', 'aks74u', 'mp5', 'skorpion', 'uzi', 'p1', 'ferrant']
