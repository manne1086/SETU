"""Minimal SIWE nonce, signature and SetuRoles verification."""

import os
import re
import secrets
import time

_nonces: dict[str, int] = {}
_ADDR = re.compile(r"0x[0-9a-fA-F]{40}")


def issue_siwe_nonce() -> str:
    nonce = secrets.token_hex(16)
    _nonces[nonce] = int(time.time()) + 300
    return nonce


def verify_siwe(message: str, signature: str) -> tuple[str, str, str]:
    match = _ADDR.search(message)
    if not match:
        raise ValueError("SIWE message has no valid address")
    address = match.group(0)
    nonce_match = re.search(r"\bNonce:\s*([a-fA-F0-9]+)", message)
    if not nonce_match:
        raise ValueError("SIWE nonce is missing")
    nonce = nonce_match.group(1)
    expiry = _nonces.pop(nonce, None)
    if expiry is None or expiry < int(time.time()):
        raise ValueError("SIWE nonce is invalid or expired")
    domain = os.getenv("SIWE_DOMAIN", "localhost").strip()
    if not message.startswith(f"{domain} wants you to sign in with your Ethereum account:"):
        raise ValueError("SIWE domain mismatch")
    chain_match = re.search(r"^Chain ID:\s*(\d+)\s*$", message, re.MULTILINE)
    expected_chain = os.getenv("SIWE_CHAIN_ID")
    if expected_chain and (not chain_match or chain_match.group(1) != expected_chain):
        raise ValueError("SIWE chain id mismatch")
    uri_match = re.search(r"^URI:\s*(\S+)\s*$", message, re.MULTILINE)
    expected_uri = os.getenv("SIWE_URI")
    if expected_uri and (not uri_match or uri_match.group(1) != expected_uri):
        raise ValueError("SIWE URI mismatch")
    try:
        from eth_account.messages import encode_defunct
        from eth_account import Account
        recovered = Account.recover_message(encode_defunct(text=message), signature=signature)
        if recovered.lower() != address.lower():
            raise ValueError("Signature does not match address")
    except ValueError:
        raise
    except Exception as exc:
        raise ValueError("SIWE signature is invalid") from exc
    rpc_url, roles_address = os.getenv("CHAIN_RPC_URL"), os.getenv("SETU_ROLES_ADDRESS")
    if not rpc_url or not roles_address:
        raise ValueError("No role mapping or deployed SetuRoles configured")
    try:
        from web3 import Web3
        abi = [{"type":"function","name":"hasRole","stateMutability":"view","inputs":[{"name":"role","type":"bytes32"},{"name":"who","type":"address"}],"outputs":[{"type":"bool"}]},{"type":"function","name":"scopeOf","stateMutability":"view","inputs":[{"name":"who","type":"address"}],"outputs":[{"type":"bytes32"}]}]
        web3 = Web3(Web3.HTTPProvider(rpc_url, request_kwargs={"timeout": 10}))
        contract = web3.eth.contract(address=Web3.to_checksum_address(roles_address), abi=abi)
        for role in ("INVESTIGATOR_ROLE", "SUPERVISOR_ROLE", "VASP_OFFICER_ROLE", "VERIFIER_ROLE"):
            role_hash = Web3.keccak(text=role)
            if contract.functions.hasRole(role_hash, Web3.to_checksum_address(address)).call():
                scope = contract.functions.scopeOf(Web3.to_checksum_address(address)).call().hex()
                return address, role, "0x" + scope.removeprefix("0x")
    except Exception as exc:
        raise RuntimeError("SetuRoles RPC query failed") from exc
    raise ValueError("Wallet has no SETU officer role")
