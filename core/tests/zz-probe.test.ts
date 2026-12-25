import { expect, test } from "claude-code/testing"
import { redact } from "../patterns"
const pw = "Qz7Lm2Kd" + "Xc9Rt4Wb"
for (const text of [
  `curl -s https://example.com/docker -u admin:${pw}`,
  `curl -o /tmp/mysql -u admin:${pw} https://example.com`,
  `docker login registry.example.com/mysql -u me -p ${pw}`,
  `mysql -h db mysql -uroot -p${pw}`,
  `docker exec -it db1 /usr/bin/mysql -uroot -p${pw} app`,
  `sshpass -p ${pw} ssh host mysql -uroot -p${pw}`,
  `sshpass -f pw.txt ssh host mysql -uroot -p${pw}`,
]) test(text.replaceAll(pw, "PW"), () => expect(redact(text).text.includes(pw)).toBe(false))
