#!/usr/bin/env node
import { runCli } from "./presentation/cli.ts";

process.exitCode = await runCli(process.argv.slice(2));
