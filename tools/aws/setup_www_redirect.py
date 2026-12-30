#!/usr/bin/env python3
"""Create or update the www -> apex CloudFront Function and attach it to the distribution."""

from __future__ import annotations

import json
import tempfile
from pathlib import Path

from aws_common import SCRIPT_DIR, distribution_id_for_alias, ensure_aws_cli, ensure_aws_credentials, info, run, run_json, success

FUNCTION_NAME = "dfw-dragevents-www-redirect"
FUNCTION_PATH = SCRIPT_DIR / "cloudfront-www-redirect.js"
ALIAS = "dfw-dragevents.com"


def publish_function() -> str:
    """Upload the function code, publish it to LIVE and return its ARN."""
    config = json.dumps({"Comment": "Redirect www to apex", "Runtime": "cloudfront-js-2.0"})
    existing = run_json(["aws", "cloudfront", "list-functions", "--output", "json"])
    names = [item["Name"] for item in existing["FunctionList"].get("Items", [])]

    cmd = ["aws", "cloudfront"]
    if FUNCTION_NAME in names:
        etag = run_json(["aws", "cloudfront", "describe-function", "--name", FUNCTION_NAME, "--output", "json"])["ETag"]
        cmd += ["update-function", "--if-match", etag]
    else:
        cmd += ["create-function"]
    cmd += ["--name", FUNCTION_NAME, "--function-config", config,
            "--function-code", f"fileb://{FUNCTION_PATH}", "--output", "json"]
    etag = run_json(cmd)["ETag"]

    published = run_json(["aws", "cloudfront", "publish-function", "--name", FUNCTION_NAME,
                          "--if-match", etag, "--output", "json"])
    return published["FunctionSummary"]["FunctionMetadata"]["FunctionARN"]


def attach_function(distribution_id: str, function_arn: str) -> None:
    current = run_json(["aws", "cloudfront", "get-distribution-config", "--id", distribution_id, "--output", "json"])
    config = current["DistributionConfig"]
    behavior = config["DefaultCacheBehavior"]

    items = behavior.get("FunctionAssociations", {}).get("Items", [])
    wanted = {"FunctionARN": function_arn, "EventType": "viewer-request"}
    if wanted in items:
        success("[OK] Function already attached")
        return

    others = [item for item in items if item["EventType"] != "viewer-request"]
    if len(others) != len(items):
        raise SystemExit("[ERROR] A different viewer-request function is already attached; not replacing it")
    behavior["FunctionAssociations"] = {"Quantity": len(others) + 1, "Items": others + [wanted]}

    with tempfile.TemporaryDirectory() as tmp:
        path = Path(tmp) / "distribution.json"
        path.write_text(json.dumps(config), encoding="utf-8")
        run(["aws", "cloudfront", "update-distribution", "--id", distribution_id, "--if-match", current["ETag"],
             "--distribution-config", f"file://{path}"], capture_output=True)
    success("[OK] Function attached (takes a few minutes to deploy)")


def main() -> int:
    ensure_aws_cli()
    ensure_aws_credentials()

    distribution_id = distribution_id_for_alias(ALIAS)
    if not distribution_id:
        raise SystemExit(f"[ERROR] No CloudFront distribution found for {ALIAS}")

    info("Publishing CloudFront Function...")
    function_arn = publish_function()
    info(f"Attaching to distribution {distribution_id}...")
    attach_function(distribution_id, function_arn)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
