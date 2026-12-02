import { BufferGeometryLoader } from 'three';
import wheat from '../../../assets/models/instanced_wind/wheat.json?raw';
import tree01 from '../../../assets/models/instanced_wind/tree-01.json?raw';
import tree02 from '../../../assets/models/instanced_wind/tree-02.json?raw';

const loader = new BufferGeometryLoader();
export const createWheatGeometry = () => loader.parse(JSON.parse(wheat));
export const createTreeGeometry = (variant = 0) => loader.parse(JSON.parse(variant === 0 ? tree01 : tree02));
