# Security (non-negotiable)

- Never commit a private key, mnemonic, `.env`, Pinata JWT or RPC key. Keep names only in `.env.example`.
- Deploy and demo from throwaway wallets that hold test tokens only. Never paste a key into chat.
- No personal data on-chain: no names, phone numbers, FIR or NCRP numbers in the clear, no wallet-to-person links. Use `keccak256(ref, salt)` for case references; evidence files go to IPFS encrypted.
- Verify signatures on the server: SIWE nonce is single-use and expires; the role comes from `SetuRoles` on-chain, not from the client.
- The legacy demo logins (`investigator123` etc.) and the JWT fallback secrets in `backend/app/core/security.py` must not ship; do not add new hardcoded credentials.
- Before each commit, scan the diff for keys, tokens and `password=`.
