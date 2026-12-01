import React from 'react';
import { createRoot } from 'react-dom/client';

// @ts-expect-error css has no types
import './index.css';
import Login from './Login';
import * as serviceWorker from './serviceWorker';

const container = document.getElementById('root');
if (container) {
    const root = createRoot(container);
    root.render(<Login />);
}

serviceWorker.unregister();
