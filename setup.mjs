import {readFileSync,writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
const file=new URL('./.codex/config.toml',import.meta.url)
const config=readFileSync(file,'utf8')
const target=fileURLToPath(new URL('./server.mjs',import.meta.url))
const marker=/^args = .* # desk-path$/m
if(!marker.test(config)) throw Error('Missing desk-path marker. Set the absolute path to server.mjs manually.')
writeFileSync(file,config.replace(marker,()=> 'args = ['+JSON.stringify(target)+'] # desk-path'))
console.log('Configured project company_desk:',target)
