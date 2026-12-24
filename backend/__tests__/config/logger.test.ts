import http from 'http';
import { AddressInfo } from 'net';
import { Writable } from 'stream';
import axios from 'axios';
import winston from 'winston';

// The production log format, read once when the logger is created
process.env.LOG_FORMAT = 'json';
import logger from '../../src/config/logger';

it('never writes the API key of a failed request to the log, and keeps the answer', async () => {
  let written = '';
  const stream = new Writable({ write: (chunk, _encoding, done) => { written += chunk; done(); } });
  logger.clear().add(new winston.transports.Stream({ stream }));

  const server = http.createServer((_req, res) => { res.statusCode = 404; res.end('{"error":"Invalid API key"}'); }).listen(0);
  const { port } = server.address() as AddressInfo;
  const error = await axios
    .post(`http://127.0.0.1:${port}/`, { code: 'x' }, { headers: { 'X-Auth-Token': 'secret-key' } })
    .catch(e => e);
  await new Promise(resolve => server.close(resolve));

  logger.error('Code runner failed:', error);
  logger.error(error);

  expect(written).toContain('Code runner failed: Request failed with status code 404');
  expect(written).toContain('Invalid API key');
  expect(written).not.toContain('secret-key');
  expect(error.response.status).toBe(404); // the caller still reads the error after logging it
});
