const fs = require('fs'); const c = fs.readFileSync('auth_content.txt','utf8'); fs.writeFileSync('src/lib/auth.js', c, 'utf8'); console.log('Written', c.split('\n').length, 'lines');
