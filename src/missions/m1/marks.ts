/** Named places. Yaw: 0 north (-Z), 90 west, 180 south, -90 east. */
import type { LevelBuilder } from '../../world/builder';
import { ROOF, GY } from './shell';
export function marks(b: LevelBuilder) {
  const M = (n: string, x: number, z: number, yaw = 0, y = 0) => b.mark(n, x, y, z, yaw);
  M('start', 30.6, 9.4, 32, ROOF);
  // staff room and washroom: Dorn
  M('d_table', 29.75, 4.7, 0); M('d_coffee', 25.6, 4.1, 90); M('d_urinal', 13.12, 15.45, 90); M('d_basin', 18.25, 14.9, -90); M('h_coffee', 25.6, 3.3, 90);
  // Kessler: north corridor, anteroom, meeting room glass
  M('k_window', 12.6, 1.1, 0); M('k_listen', 11.0, 5.0, 90); M('k_suite', 8.9, 5.0, 90); M('k_glass', 19.8, 11.1, 0); M('k_east', 29.2, 11.0, -90); M('k_west', 11.2, 18.4, 180);
  // Weiss: typing pool and archive
  M('w_south', 9.7, 31.4, 180); M('w_east', 21.0, 30.9, -90); M('w_mid', 11.4, 25.8, 0); M('w_arch', 8.3, 16.6, 60); M('w_shelf', 6.45, 13.25, 90);
  // Ruhl: tape room, south corridor, goods lobby
  M('r_tapes', 23.6, 14.9, 180); M('r_racks', 22.0, 18.1, 180); M('r_goods', 36.2, 27.6, 180); M('r_west', 13.0, 21.0, 90); M('r_break', 38.9, 5.6, -90); M('r_plant', 34.85, 4.75, -60);
  // Adler: lobby
  M('a_desk', 31.85, 16.0, -90); M('a_lifts', 38.5, 16.1, -90); M('a_north', 31.2, 11.0, 90); M('a_south', 31.4, 20.9, 90);
  // control
  M('c_brandt', 26.92, 24.7, 90); M('c_hoff', 26.92, 26.1, 90); M('c_door', 25.6, 23.3, 0); M('c_look', 28.6, 24.2, 90); M('c_phone', 28.5, 28.9, 155);
  // garage
  M('g_booth', 6.4, 22.0, 0, GY); M('g_m1', 34.5, 21.0, -90, GY); M('g_m2', 21.5, 22.6, 180, GY); M('g_m3', 11.4, 19.6, 90, GY); M('g_m4', 25.0, 18.4, 0, GY); M('g_bar', 6.0, 19.6, 90, GY); M('g_wait', 33.4, 28.9, 180, GY); M('g_lift', 35.2, 28.6, 180, GY); M('g_car', 27.4, 22.6, 0, GY); M('nav_ramp', -4, 18.2, 90, GY + 1.6);
}
