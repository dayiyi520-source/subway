import './index.css';
import { CanvasApp } from './canvas/CanvasApp';
import { createPlatformAdapter } from './platform/PlatformAdapter';

const platform = createPlatformAdapter('gameCanvas');
const app = new CanvasApp(platform);
app.start();
