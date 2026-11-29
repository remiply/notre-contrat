// Génère le code SDK n8n (connecteur officiel) d'un workflow « Notre contrat ».
// Usage : node n8n/generer.js etat
const fs = require('fs');
const path = require('path');
const action = process.argv[2];
const TABLE = 'ObWDkbgQaDoCjZt1';
const moteur = fs.readFileSync(path.join(__dirname, 'moteur.js'), 'utf8').replace(/\nif \(typeof module[^\n]*\n?/, '\n').trim();
const glue = `
const rows = $input.all().map(function (i) { return i.json; });
const out = moteur(rows, $('Webhook').first().json.body || {}, '${action}', Date.now());
return [{ json: { response: out.response, doWrite: out.writes.length > 0, writes: out.writes } }];`;
process.stdout.write(`import { workflow, node, trigger, ifElse } from '@n8n/workflow-sdk';
const T = { __rl: true, mode: 'id', value: '${TABLE}' };
const col = (n) => ({ id: n, displayName: n, required: false, defaultMatch: false, display: true, type: 'string', readOnly: false, removed: false });
const webhook = trigger({ type: 'n8n-nodes-base.webhook', version: 2.1, config: { name: 'Webhook', position: [200, 300],
  parameters: { httpMethod: 'POST', path: 'contrat-${action}', responseMode: 'responseNode', options: { allowedOrigins: '*' } } }, output: [{ body: { p: '{}' } }] });
const lire = node({ type: 'n8n-nodes-base.dataTable', version: 1.1, config: { name: 'Lire la table', position: [420, 300], executeOnce: true, alwaysOutputData: true,
  parameters: { resource: 'row', operation: 'get', dataTableId: T, returnAll: true } }, output: [{ cle: 'session', data: '{}' }] });
const logique = node({ type: 'n8n-nodes-base.code', version: 2, config: { name: 'Logique', position: [640, 300],
  parameters: { mode: 'runOnceForAllItems', jsCode: String.raw\`${moteur}
${glue}\` } }, output: [{ response: { ok: true }, doWrite: false, writes: [] }] });
const aEcrire = ifElse({ version: 2.3, config: { name: 'À écrire ?', position: [860, 300], parameters: { looseTypeValidation: true, conditions: {
  options: { caseSensitive: true, leftValue: '', typeValidation: 'loose' }, combinator: 'and',
  conditions: [{ id: 'c1', leftValue: '={{ $json.doWrite }}', rightValue: true, operator: { type: 'boolean', operation: 'true', singleValue: true } }] } } } });
const eclater = node({ type: 'n8n-nodes-base.code', version: 2, config: { name: 'Une ligne par écriture', position: [1080, 200],
  parameters: { mode: 'runOnceForAllItems', jsCode: 'return $input.first().json.writes.map(function (w) { return { json: w }; });' } }, output: [{ cle: 'session' }] });
const ecrire = node({ type: 'n8n-nodes-base.dataTable', version: 1.1, config: { name: 'Écrire la ligne', position: [1300, 200], parameters: {
  resource: 'row', operation: 'upsert', dataTableId: T, matchType: 'allConditions',
  filters: { conditions: [{ keyName: 'cle', condition: 'eq', keyValue: '={{ $json.cle }}' }] },
  columns: { mappingMode: 'defineBelow', value: { kind: '={{ $json.kind }}', cle: '={{ $json.cle }}', data: '={{ $json.data }}', maj: '={{ $json.maj }}' },
    matchingColumns: [], schema: ['kind', 'cle', 'data', 'maj'].map(col), attemptToConvertTypes: false, convertFieldsToString: false } } }, output: [{ id: 1 }] });
const repondre = node({ type: 'n8n-nodes-base.respondToWebhook', version: 1.5, config: { name: 'Répondre', position: [1520, 300], executeOnce: true, parameters: {
  respondWith: 'json', responseBody: "={{ JSON.stringify($('Logique').first().json.response) }}",
  options: { responseHeaders: { entries: [{ name: 'Cache-Control', value: 'no-store' }] } } } } });
export default workflow('notre-contrat-${action}', 'Notre contrat – ${action}', { settings: { executionOrder: 'v1', saveDataSuccessExecution: 'none', saveManualExecutions: false, saveExecutionProgress: false, saveDataErrorExecution: 'all' } })
  .add(webhook).to(lire).to(logique).to(aEcrire.onTrue(eclater.to(ecrire.to(repondre))).onFalse(repondre));
`);
