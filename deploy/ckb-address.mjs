// CKB full-format address (RFC 0021): bech32m(hrp, 0x00 | code_hash | hash_type | args).
// Used to show the funding address a Fiber node reports in node_info.default_funding_lock_script.
const CHARSET = "qpzry9x8gf2tvdw0s3jn54khce6mua7l";
const BECH32M = 0x2bc830a3;

function polymod(values) {
  const G = [0x3b6a57b2, 0x26508e6d, 0x1ea119fa, 0x3d4233dd, 0x2a1462b3];
  let chk = 1;
  for (const v of values) {
    const top = chk >>> 25;
    chk = ((chk & 0x1ffffff) << 5) ^ v;
    for (let i = 0; i < 5; i++) if ((top >>> i) & 1) chk ^= G[i];
  }
  return chk >>> 0;
}

const hrpExpand = (hrp) => [...[...hrp].map((c) => c.charCodeAt(0) >> 5), 0, ...[...hrp].map((c) => c.charCodeAt(0) & 31)];

function toWords(bytes) {
  let acc = 0, bits = 0;
  const out = [];
  for (const b of bytes) {
    acc = (acc << 8) | b;
    bits += 8;
    while (bits >= 5) {
      bits -= 5;
      out.push((acc >> bits) & 31);
    }
  }
  if (bits > 0) out.push((acc << (5 - bits)) & 31);
  return out;
}

export function bech32m(hrp, bytes) {
  const data = toWords(bytes);
  const mod = polymod([...hrpExpand(hrp), ...data, 0, 0, 0, 0, 0, 0]) ^ BECH32M;
  const checksum = Array.from({ length: 6 }, (_, i) => (mod >>> (5 * (5 - i))) & 31);
  return `${hrp}1${[...data, ...checksum].map((d) => CHARSET[d]).join("")}`;
}

const HASH_TYPE = { data: 0, type: 1, data1: 2, data2: 4 };
const hex = (s) => Buffer.from(s.replace(/^0x/, ""), "hex");

/** script: { code_hash, hash_type, args } as returned by Fiber/CKB RPC. */
export function scriptToAddress(script, network = "testnet") {
  const ht = HASH_TYPE[script.hash_type];
  if (ht === undefined) throw new Error(`unknown hash_type ${script.hash_type}`);
  const payload = Buffer.concat([Buffer.from([0x00]), hex(script.code_hash), Buffer.from([ht]), hex(script.args)]);
  return bech32m(network === "mainnet" ? "ckb" : "ckt", payload);
}
