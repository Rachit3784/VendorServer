import http from 'http';
import { app } from './app.js';
import { PORT } from './config/Env_Variable.js';

const server = http.createServer(app);




server.listen(PORT, () => {
    console.log(`Server is running on port ${PORT} at url http://localhost:${PORT}`);
});

