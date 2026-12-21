# Tech stack

| Area | Choice |
| --- | --- |
| Contracts | Solidity 0.8.x, Hardhat (TypeScript), OpenZeppelin 5, hardhat-verify |
| Chain | Polygon Amoy (fallback Sepolia) |
| Backend | Python 3.11, FastAPI, SQLAlchemy async + SQLite, web3.py (events), httpx |
| Frontend | Next.js 14, React 18, wagmi v2 + viem, RainbowKit, SIWE |
| Storage | IPFS via Pinata (encrypted files) |
| CI | GitHub Actions: contracts, backend, frontend, gitleaks |
| Deploy | Render (backend), Vercel (frontend) |

Check current library versions before installing; pin them in `package.json`.

## Commands
- Contracts: `cd contracts && npm ci && npx hardhat test` · local chain `npx hardhat node` · deploy `npx hardhat run scripts/deploy.ts --network amoy` · ABIs `npm run export-abi`
- Backend: `cd backend && pip install -r requirements.txt && python -m uvicorn app.main:app --reload` · tests `pytest tests/unit -q`
- Frontend: `cd frontend && npm ci && npm run dev` · types `npx tsc --noEmit`
- Dependencies: `python scripts/check_deps.py --summary`

## Environment (names only; values in `.env`, never committed)
`AMOY_RPC_URL`, `DEPLOYER_PRIVATE_KEY` (throwaway), `POLYGONSCAN_API_KEY`, `PINATA_JWT`, `JWT_SECRET_KEY`, `NEXT_PUBLIC_CHAIN_ID`, `NEXT_PUBLIC_WALLETCONNECT_ID`
