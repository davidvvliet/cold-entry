import type { RoomTable } from '../../core/hd/fitout';
export default {
  style: 'concrete',
  skins: [{ mat: 'plaster_cracked', to: 'plaster_cracked_c', size: 3.4, in: ['chapel'] }, { mat: 'plaster_cracked_b', size: 3.1, in: ['chapel'] }, { mat: 'painted_metal_grey', to: 'painted_metal_grey_c', in: ['cabin'] } /* rust in patches the size of a hand read as camouflage overhead */], // one flake of plaster must not come back every 90 cm
  rooms: { mess: 'barracks', duty: 'barracks', chapel: { style: 'stone', supply: 'none', switch: 'none' }, cabin: 'steel', outfall: { style: 'stone', supply: 'none', switch: 'none' }, culvert: { style: 'stone', supply: 'none', switch: 'none' }, pumps: 'steel', torpedoes: { supply: 'tray' }, vault: 'none', dock: { switch: 'none', socket: 'none', foot: 'none' }, dockfloor: { switch: 'none', socket: 'none' }, pit: 'none' },
} satisfies RoomTable;
