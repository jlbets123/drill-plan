import {Resvg} from '@resvg/resvg-js';
import fs from 'fs';
const [,, inp, out, w] = process.argv;
const r = new Resvg(fs.readFileSync(inp,'utf8'), {fitTo:{mode:'width', value:+w||800}, font:{loadSystemFonts:false}});
fs.writeFileSync(out, r.render().asPng());
