"use client";
import * as Dialog from "@radix-ui/react-dialog";
import {
  address,
  evaluate,
  exportPayload,
  native,
  policyCall,
  safeAbi,
  transferCall,
  units,
  type Asset,
  type Recipient,
} from "@treasuryguard/policy-sdk";
import { readEvents } from "@treasuryguard/policy-sdk/events";
import { inspectSafe } from "@treasuryguard/policy-sdk/inspection";
import {
  readModulePermission,
  readPolicy,
  resolveRecipientName,
  simulateGuard,
  simulateSignedSafe,
} from "@treasuryguard/policy-sdk/reads";
import { Button } from "@treasuryguard/ui";
import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronDown,
  Clock3,
  Copy,
  Download,
  LayoutDashboard,
  Menu,
  Network,
  Plus,
  Settings,
  Shield,
  ShieldCheck,
  SlidersHorizontal,
  Users,
  Wallet,
  X,
  Zap,
} from "lucide-react";
import { motion } from "motion/react";
import { useEffect, useState } from "react";
import { encodeFunctionData, formatUnits, type Address } from "viem";
import { SpendingHistory } from "../components/spending-history";
import { WalletConnection } from "./providers";

const A = "0x1111111111111111111111111111111111111111" as Address;
const B = "0x2222222222222222222222222222222222222222" as Address;
const C = "0x3333333333333333333333333333333333333333" as Address;
const token = "0x4444444444444444444444444444444444444444" as Address;
const initialAssets: Asset[] = [
  {
    address: native,
    symbol: "ETH",
    decimals: 18,
    enabled: true,
    max: 5n * 10n ** 18n,
    daily: 20n * 10n ** 18n,
    spent: 134n * 10n ** 17n,
    cooldown: 3600n,
    last: 0n,
    hasSpent: false,
  },
  {
    address: token,
    symbol: "TUSD",
    decimals: 6,
    enabled: true,
    max: 5000n * 10n ** 6n,
    daily: 20000n * 10n ** 6n,
    spent: 7400n * 10n ** 6n,
    cooldown: 7200n,
    last: BigInt(Math.floor(Date.now() / 1000)),
    hasSpent: true,
  },
];
const initialRecipients: Recipient[] = [
  { address: A, label: "Operations multisig", allowed: true },
  { address: B, label: "Protocol foundation", allowed: true },
  { address: C, label: "Grants committee", allowed: true },
];
const nav = [
  ["Overview", LayoutDashboard],
  ["Spending Policies", SlidersHorizontal],
  ["Recipients", Users],
  ["Transaction Simulator", Zap],
  ["Activity", Activity],
  ["Safe Configuration", Network],
  ["Security & Recovery", ShieldCheck],
  ["Settings", Settings],
] as const;
const safeDemo = "0x8a17b240ff971db852c81c348a1c552088a479d2";
const demoModule = "0x5555555555555555555555555555555555555555";
const fmt = (n: bigint, d: number) => {
  const [whole, fraction] = formatUnits(n, d).split(".");
  if (!fraction) return whole;
  return whole + "." + fraction.slice(0, 4) + (fraction.length > 4 ? "…" : "");
};
const short = (s: string) =>
  s.length > 16 ? s.slice(0, 8) + "…" + s.slice(-6) : s;
type Entry = {
  hash?: string;
  title: string;
  detail: string;
  time: string;
  kind: "spend" | "policy" | "simulation";
};
const seed: Entry[] = [
  {
    title: "Transfer authorized",
    detail: "3.2 ETH · Operations multisig",
    time: "12 min ago",
    kind: "spend",
  },
  {
    title: "Daily limit updated",
    detail: "ETH spending policy",
    time: "2 hours ago",
    kind: "policy",
  },
  {
    title: "Transfer authorized",
    detail: "2.5 ETH · Grants committee",
    time: "5 hours ago",
    kind: "spend",
  },
  {
    title: "Recipient added",
    detail: "Protocol foundation",
    time: "Yesterday",
    kind: "policy",
  },
];
function saveFile(name: string, content: string, type = "application/json") {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}
function copy(s: string) {
  return navigator.clipboard.writeText(s);
}
function Pill({
  children,
  warn = false,
}: {
  children: React.ReactNode;
  warn?: boolean;
}) {
  return (
    <span className={"pill " + (warn ? "warn" : "")}>
      <i />
      {children}
    </span>
  );
}
function Panel({
  title,
  subtitle,
  children,
  action,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <section className="panel">
      <div className="panelhead">
        <div>
          <h2>{title}</h2>
          {subtitle && <p>{subtitle}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}
export default function Page() {
  const [page, setPage] = useState<string>("Overview"),
    [collapsed, setCollapsed] = useState(false),
    [mobile, setMobile] = useState(false);
  const [assets, setAssets] = useState(() =>
      initialAssets.map((a) =>
        a.address === token
          ? { ...a, last: BigInt(Math.floor(Date.now() / 1000)) }
          : a,
      ),
    ),
    [recipients, setRecipients] = useState(initialRecipients),
    [entries, setEntries] = useState(seed);
  const [live, setLive] = useState(false),
    [rpc, setRpc] = useState(""),
    [safe, setSafe] = useState(""),
    [guard, setGuard] = useState("");
  const [readAsset, setReadAsset] = useState(native as string),
    [readRecipient, setReadRecipient] = useState("");
  const [fromBlock, setFromBlock] = useState(""),
    [toBlock, setToBlock] = useState("");
  const [inspection, setInspection] = useState<Awaited<
    ReturnType<typeof inspectSafe>
  > | null>(null);
  const [snapshot, setSnapshot] = useState("");
  const [status, setStatus] = useState("Demo coverage"),
    [liveInfo, setLiveInfo] = useState(""),
    [notice, setNotice] = useState("");
  const [assetIndex, setAssetIndex] = useState(0),
    [dest, setDest] = useState(A as string),
    [amount, setAmount] = useState("1");
  const [route, setRoute] = useState("Owner"),
    [moduleAddress, setModuleAddress] = useState("");
  const [modulePermission, setModulePermission] = useState<Awaited<
    ReturnType<typeof readModulePermission>
  > | null>(null);
  const [dialog, setDialog] = useState<
      "asset" | "recipient" | "recovery" | null
    >(null),
    [editIndex, setEditIndex] = useState(0);
  const [ensName, setEnsName] = useState("");
  const [ensResult, setEnsResult] = useState("");
  const [editingRecipient, setEditingRecipient] = useState(false);
  const [previewResult, setPreviewResult] = useState("");
  const [enabled, setEnabled] = useState(true);
  const [formAddress, setFormAddress] = useState(""),
    [label, setLabel] = useState(""),
    [max, setMax] = useState(""),
    [daily, setDaily] = useState(""),
    [cool, setCool] = useState(""),
    [cap, setCap] = useState("");
  const [removalRoute, setRemovalRoute] = useState<"transaction" | "module">(
    "transaction",
  );
  const [moduleInput, setModuleInput] = useState(""),
    [moduleAsset, setModuleAsset] = useState(native as string),
    [moduleCap, setModuleCap] = useState("0");
  const [signedCall, setSignedCall] = useState("");
  const [executor, setExecutor] = useState("");
  const [signedResult, setSignedResult] = useState("");
  const [rpcResult, setRpcResult] = useState("");
  const [payload, setPayload] = useState(""),
    [error, setError] = useState(""),
    [filter, setFilter] = useState(""),
    [light, setLight] = useState(false);
  const [now, setNow] = useState(() => BigInt(Math.floor(Date.now() / 1000)));
  useEffect(() => {
    const t = setInterval(
      () => setNow(BigInt(Math.floor(Date.now() / 1000))),
      15000,
    );
    return () => clearInterval(t);
  }, []);
  const asset = assets[assetIndex];
  let quantity = 0n,
    valid = true;
  try {
    quantity = units(amount, asset?.decimals ?? 18);
    address(dest);
  } catch {
    valid = false;
  }
  const recipient = recipients.find(
    (r) => r.address.toLowerCase() === dest.toLowerCase(),
  );
  const result = evaluate(asset, recipient, quantity, now);
  const moduleOK = live
    ? !!modulePermission &&
      modulePermission.enabled &&
      modulePermission.allowed &&
      modulePermission.module.toLowerCase() === moduleAddress.toLowerCase() &&
      modulePermission.asset.toLowerCase() === asset?.address.toLowerCase() &&
      quantity <= modulePermission.cap
    : moduleAddress.toLowerCase() === demoModule &&
      asset?.address === native &&
      quantity <= 10n ** 18n;
  const routeOK = route === "Owner" || (route === "Module" && moduleOK);
  const allowed =
    valid &&
    result.allowed &&
    routeOK &&
    (!live || (!!snapshot && status === "Both addresses match"));
  const navigate = (p: string) => {
    setRpcResult("");
    setSignedCall("");
    setSignedResult("");
    setPage(p);
    setMobile(false);
    setNotice("");
    setPayload("");
    setError("");
  };
  const addEntry = (e: Entry) => setEntries((old) => [e, ...old]);
  const openAsset = (i: number) => {
    const a = assets[i];
    setEditIndex(i);
    setEnabled(a.enabled);
    setFormAddress(a.address);
    setMax(formatUnits(a.max, a.decimals));
    setDaily(formatUnits(a.daily, a.decimals));
    setCool(a.cooldown.toString());
    setError("");
    setDialog("asset");
  };
  const openRecipient = (recipient?: Recipient) => {
    setEditingRecipient(!!recipient);
    setEnsName("");
    setEnsResult("");
    setFormAddress(recipient?.address ?? "");
    setLabel(recipient?.label ?? "");
    setCap(
      recipient?.cap !== undefined
        ? formatUnits(recipient.cap, asset?.decimals ?? 18)
        : "",
    );
    setError("");
    setDialog("recipient");
  };
  const close = () => {
    setDialog(null);
    setPreviewResult("");
    setError("");
  };
  const preview = (() => {
    try {
      if (dialog === "asset" && assets[editIndex]) {
        const a = assets[editIndex];
        if (!/^\d+$/.test(cool) || BigInt(cool) > 18446744073709551615n)
          return null;
        return policyCall("setAsset", [
          a.address,
          {
            enabled,
            maxTransaction: units(max, a.decimals),
            dailyCap: units(daily, a.decimals),
            cooldown: BigInt(cool),
          },
        ]);
      }
      if (dialog === "recipient")
        return policyCall("setRecipient", [
          address(formAddress),
          {
            allowed: true,
            capped: !!cap,
            cap: cap ? units(cap, asset?.decimals ?? 18) : 0n,
          },
        ]);
    } catch {
      /* Incomplete form */
    }
    return null;
  })();
  async function simulatePreview() {
    if (!preview || !live) return;
    try {
      const result = await simulateGuard(
        rpc,
        address(safe),
        address(guard),
        address(guard),
        0n,
        preview,
      );
      setPreviewResult(
        "Guard pre-hook accepted at block " +
          result.block +
          ". Owner signatures and execution remain unverified.",
      );
    } catch (e) {
      setPreviewResult("Guard pre-hook rejected or RPC failed. " + String(e));
    }
  }
  const submitAsset = () => {
    try {
      const a = assets[editIndex],
        m = units(max, a.decimals),
        d = units(daily, a.decimals);
      if (!/^\d+$/.test(cool) || BigInt(cool) > 18446744073709551615n)
        throw Error("Invalid cooldown");
      const next = { ...a, enabled, max: m, daily: d, cooldown: BigInt(cool) };
      const data = policyCall("setAsset", [
        a.address,
        { enabled, maxTransaction: m, dailyCap: d, cooldown: BigInt(cool) },
      ]);
      if (live) {
        setPayload(exportPayload(address(guard), 0n, data));
        setNotice(
          "Safe proposal payload prepared. Collect owner signatures separately.",
        );
      } else {
        setAssets((old) => old.map((v, i) => (i === editIndex ? next : v)));
        addEntry({
          title: "Policy updated in demo",
          detail: a.symbol,
          time: "Just now",
          kind: "policy",
        });
      }
      close();
    } catch (e) {
      setError(String(e));
    }
  };
  const labelKey = () =>
    `treasuryguard.labels.${inspection?.chainId}.${safe.toLowerCase()}`;
  function localLabels(): Record<string, string> {
    try {
      const raw = JSON.parse(localStorage.getItem(labelKey()) ?? "{}");
      return typeof raw === "object" && raw !== null ? raw : {};
    } catch {
      return {};
    }
  }
  async function resolveName() {
    try {
      const resolved = await resolveRecipientName(rpc, ensName);
      setFormAddress(resolved.address);
      setEnsResult(
        `Resolved at block ${resolved.block}. Inspect the full address above.`,
      );
      setError("");
    } catch (e) {
      setError(String(e));
    }
  }
  const submitRecipient = () => {
    try {
      const addr = address(formAddress);
      const c = cap ? units(cap, asset?.decimals ?? 18) : 0n;
      const data = policyCall("setRecipient", [
        addr,
        { allowed: true, capped: !!cap, cap: c },
      ]);
      if (live) {
        try {
          localStorage.setItem(
            labelKey(),
            JSON.stringify({
              ...localLabels(),
              [addr.toLowerCase()]: label || short(addr),
            }),
          );
        } catch {
          /* Local storage may be unavailable */
        }
        setPayload(exportPayload(address(guard), 0n, data));
        setNotice("Safe proposal payload prepared.");
      } else {
        setRecipients((old) => [
          ...old.filter((r) => r.address.toLowerCase() !== addr.toLowerCase()),
          {
            address: addr,
            label: label || short(addr),
            allowed: true,
            cap: cap ? c : undefined,
          },
        ]);
        addEntry({
          title: "Recipient added in demo",
          detail: label || addr,
          time: "Just now",
          kind: "policy",
        });
      }
      close();
    } catch (e) {
      setError(String(e));
    }
  };
  const removeRecipient = (r: Recipient) => {
    try {
      const data = policyCall("setRecipient", [
        r.address,
        { allowed: false, capped: false, cap: 0n },
      ]);
      if (live) {
        setPayload(exportPayload(address(guard), 0n, data));
        setNotice("Safe proposal payload prepared.");
      } else {
        setRecipients((old) => old.filter((v) => v.address !== r.address));
        addEntry({
          title: "Recipient removed in demo",
          detail: r.label,
          time: "Just now",
          kind: "policy",
        });
      }
    } catch (e) {
      setError(String(e));
    }
  };
  async function inspect() {
    setError("");
    setNotice("");
    try {
      const result = await inspectSafe(
        rpc,
        address(safe),
        guard.trim() ? address(guard) : undefined,
      );
      setStatus(result.status);
      setInspection(result);
      setLiveInfo(
        `${result.chainId === 11155111 ? "Sepolia" : "Anvil"} · Safe ${result.version} · ${result.threshold}/${result.owners.length} threshold · Block ${result.block}`,
      );
      setLive(true);
      setSnapshot("");
      setAssets([]);
      setRecipients([]);
      setEntries([]);
      setNotice(
        "RPC configuration inspected. Contract identity and guard bytecode still require independent verification.",
      );
    } catch (e) {
      setError(String(e));
    }
  }
  async function loadPolicy() {
    setError("");
    setNotice("");
    try {
      if (status !== "Both addresses match")
        throw Error("Both guard addresses must match first");
      const read = await readPolicy(
        rpc,
        address(guard),
        address(readAsset),
        address(readRecipient),
      );
      setAssets((old) => [
        ...old.filter(
          (a) => a.address.toLowerCase() !== read.asset.address.toLowerCase(),
        ),
        read.asset,
      ]);
      setRecipients((old) => [
        ...old.filter(
          (r) =>
            r.address.toLowerCase() !== read.recipient.address.toLowerCase(),
        ),
        {
          ...read.recipient,
          label:
            localLabels()[read.recipient.address.toLowerCase()] ||
            read.recipient.label,
        },
      ]);
      setAssetIndex(
        Math.max(
          0,
          assets.findIndex(
            (a) => a.address.toLowerCase() === read.asset.address.toLowerCase(),
          ) >= 0
            ? assets.findIndex(
                (a) =>
                  a.address.toLowerCase() === read.asset.address.toLowerCase(),
              )
            : assets.length,
        ),
      );
      setDest(read.recipient.address);
      setNow(read.timestamp);
      setSnapshot("Policy snapshot at block " + read.block);
      setNotice("Policy snapshot loaded. Refresh before signing.");
    } catch (e) {
      setError(String(e));
    }
  }
  async function loadEvents() {
    setError("");
    setNotice("");
    try {
      if (!/^\d+$/.test(fromBlock) || !/^\d+$/.test(toBlock))
        throw Error("Enter valid block numbers");
      const logs = await readEvents(
        rpc,
        address(guard),
        BigInt(fromBlock),
        BigInt(toBlock),
        address(safe),
      );
      setEntries(
        logs
          .filter((l) =>
            [
              "SpendFinalized",
              "SpendFailed",
              "AssetConfigured",
              "RecipientConfigured",
              "ModuleConfigured",
              "ModuleAssetConfigured",
              "ChangedGuard",
              "ChangedModuleGuard",
            ].includes(l.name),
          )
          .reverse()
          .map((l) => ({
            title: l.name,
            detail: JSON.stringify(l.args, (_, v) =>
              typeof v === "bigint" ? v.toString() : v,
            ),
            time: new Date(Number(l.timestamp) * 1000).toISOString(),
            hash: l.hash,
            kind: l.name.startsWith("Spend") ? "spend" : "policy",
          })),
      );
      setNotice("Event page loaded. Recheck after chain reorganizations.");
    } catch (e) {
      setError(String(e));
    }
  }
  async function deployGuardPayload() {
    try {
      if (
        !inspection ||
        !live ||
        guard ||
        inspection.status !== "Guard not installed"
      )
        throw Error("Inspect a fresh Safe without a guard first");
      const { prepareGuardDeployment } =
        await import("@treasuryguard/policy-sdk/deployment");
      const tx = prepareGuardDeployment(inspection.chainId, address(safe));
      setPayload(JSON.stringify(tx, null, 2));
      setNotice(
        "Unsigned guard deployment prepared. Review the chain, constructor Safe and bytecode before signing with a funded testnet account.",
      );
    } catch (e) {
      setError(String(e));
    }
  }
  function installPayload(which: "transaction" | "module") {
    try {
      if (!live) throw Error("Inspect a testnet Safe first");
      const fn = which === "transaction" ? "setGuard" : "setModuleGuard";
      const data = encodeFunctionData({
        abi: safeAbi,
        functionName: fn,
        args: [address(guard)],
      });
      setPayload(exportPayload(address(safe), 0n, data));
      setNotice(
        "Installation proposal prepared. Verify guard bytecode and collect Safe signatures.",
      );
    } catch (e) {
      setError(String(e));
    }
  }
  function moduleProposal() {
    try {
      const m = address(moduleInput),
        a = address(moduleAsset);
      if (!/^\d+$/.test(moduleCap)) throw Error("Enter a base-unit cap");
      const data = policyCall("setModuleAsset", [
        m,
        a,
        true,
        BigInt(moduleCap),
      ]);
      setPayload(exportPayload(address(guard), 0n, data));
      setNotice(
        "Module asset permission proposal prepared. Enable the module separately through setModule.",
      );
    } catch (e) {
      setError(String(e));
    }
  }
  async function buildSigningData() {
    setError("");
    setNotice("");
    try {
      if (!live) throw Error("Inspect a live Safe first");
      const tx = JSON.parse(payload) as {
        to: string;
        value: string;
        data: `0x${string}`;
      };
      const { default: Safe } = await import("@safe-global/protocol-kit");
      const kit = await Safe.init({
        provider: rpc,
        safeAddress: address(safe),
      });
      const prepared = await kit.createTransaction({
        transactions: [
          { to: address(tx.to), value: tx.value, data: tx.data, operation: 0 },
        ],
        options: { gasPrice: "0" },
      });
      const hash = await kit.getTransactionHash(prepared);
      setPayload(
        JSON.stringify(
          {
            ...prepared.data,
            safeAddress: safe,
            chainId: await kit.getChainId().then((v) => v.toString()),
            safeTxHash: hash,
          },
          null,
          2,
        ),
      );
      setNotice(
        "Safe signing data prepared. Verify the chain, nonce and hash before signing.",
      );
    } catch (e) {
      setError(String(e));
    }
  }
  async function simulateSigned() {
    setSignedResult("");
    try {
      if (!/^0x(?:[0-9a-fA-F]{2})+$/.test(signedCall))
        throw Error("Enter valid signed calldata");
      const result = await simulateSignedSafe(
        rpc,
        address(safe),
        address(executor),
        signedCall as `0x${string}`,
      );
      setSignedResult(
        `Safe returned ${result.success} at block ${result.block} · ${new Date(Number(result.timestamp) * 1000).toISOString()}. No transaction was submitted.`,
      );
    } catch (e) {
      setSignedResult("Safe simulation reverted or RPC failed. " + String(e));
    }
  }
  async function simulateRpc() {
    setRpcResult("");
    setError("");
    try {
      if (!live || !asset || !valid || !snapshot)
        throw Error("Load a live policy snapshot first");
      const data =
        asset.address === native ? "0x" : transferCall(address(dest), quantity);
      const to = asset.address === native ? address(dest) : asset.address;
      const value = asset.address === native ? quantity : 0n;
      const result = await simulateGuard(
        rpc,
        address(safe),
        address(guard),
        to,
        value,
        data,
        route === "Module" ? address(moduleAddress) : undefined,
      );
      setRpcResult(
        "Guard pre-hook accepted at block " +
          result.block +
          " · " +
          new Date(Number(result.timestamp) * 1000).toISOString() +
          ". Safe signatures and execution remain unverified.",
      );
    } catch (e) {
      setRpcResult("Guard pre-hook rejected or RPC failed. " + String(e));
    }
  }
  async function inspectModule() {
    try {
      if (!live || !asset) throw Error("Load a live asset policy first");
      const permission = await readModulePermission(
        rpc,
        address(guard),
        address(moduleAddress),
        asset.address,
      );
      setModulePermission(permission);
      setNotice("Module permission loaded at block " + permission.block);
    } catch (e) {
      setModulePermission(null);
      setError(String(e));
    }
  }
  const prepare = () => {
    if (!allowed || !asset) return;
    const data =
      asset.address === native ? "0x" : transferCall(address(dest), quantity);
    if (route === "Module") {
      const to = asset.address === native ? address(dest) : asset.address;
      const value = asset.address === native ? quantity : 0n;
      const invocation = encodeFunctionData({
        abi: safeAbi,
        functionName: "execTransactionFromModule",
        args: [to, value, data, 0],
      });
      setPayload(
        JSON.stringify(
          {
            executionRoute: "module",
            requiredCaller: address(moduleAddress),
            to: live ? address(safe) : safeDemo,
            value: "0",
            data: invocation,
          },
          null,
          2,
        ),
      );
      setNotice(
        "Module invocation prepared. The enabled module must initiate this call through its own authorized interface.",
      );
      return;
    }
    setPayload(
      exportPayload(
        asset.address === native ? address(dest) : asset.address,
        asset.address === native ? quantity : 0n,
        data,
      ),
    );
    setNotice("Transaction payload prepared for Safe owner approval.");
  };
  const resetDemo = () => {
    setLive(false);
    setInspection(null);
    setAssets(
      initialAssets.map((a) =>
        a.address === token
          ? { ...a, last: BigInt(Math.floor(Date.now() / 1000)) }
          : a,
      ),
    );
    setRecipients(initialRecipients);
    setEntries(seed);
    setStatus("Demo coverage");
    setSnapshot("");
    setLiveInfo("");
    setError("");
    setPayload("");
    setNotice("");
    setAssetIndex(0);
  };
  const coverage = live ? status : "Both guards installed";
  const timeline = (items: Entry[]) => (
    <div className="timeline">
      {items.map((e, i) => (
        <div className="event" key={i}>
          <div className={"eventicon " + e.kind}>
            {e.kind === "spend" ? (
              <ArrowUpRight size={17} />
            ) : e.kind === "policy" ? (
              <SlidersHorizontal size={17} />
            ) : (
              <Zap size={17} />
            )}
          </div>
          <div className="eventbody">
            <strong>{e.title}</strong>
            <span>{e.detail}</span>
            {e.hash && (
              <a
                href={
                  liveInfo.startsWith("Sepolia")
                    ? "https://sepolia.etherscan.io/tx/" + e.hash
                    : undefined
                }
                target="_blank"
                rel="noreferrer"
              >
                {short(e.hash)}
              </a>
            )}
          </div>
          <time>{e.time}</time>
        </div>
      ))}
    </div>
  );
  const empty = (
    <p className="empty">
      No verified data available. Configure a supported network and inspect your
      Safe.
    </p>
  );
  return (
    <div className={"shell " + (light ? "light" : "")}>
      <aside
        className={`sidebar ${collapsed ? "collapsed" : ""} ${mobile ? "mobileopen" : ""}`}
      >
        <div className="brand">
          <div className="brandmark">
            <ShieldCheck size={25} />
          </div>
          {!collapsed && (
            <div>
              <b>TreasuryGuard</b>
              <small>CONTROL CONSOLE</small>
            </div>
          )}
          <button
            className="mobileclose"
            aria-label="Close navigation"
            onClick={() => setMobile(false)}
          >
            <X size={20} />
          </button>
        </div>
        <div className="navlabel">{collapsed ? "" : "WORKSPACE"}</div>
        <nav aria-label="Main navigation">
          {nav.map(([name, Icon], i) => (
            <button
              title={name}
              key={name}
              className={page === name ? "selected" : ""}
              onClick={() => navigate(name)}
            >
              <Icon size={19} />
              {!collapsed && <span>{name}</span>}
              {i === 0 && !collapsed && page === name && <i />}
            </button>
          ))}
        </nav>
        <div className="sidebottom">
          <button
            onClick={() => setCollapsed(!collapsed)}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            <Menu size={18} />
            {!collapsed && "Collapse sidebar"}
          </button>
        </div>
      </aside>
      {mobile && (
        <button
          className="backdrop"
          aria-label="Close navigation"
          onClick={() => setMobile(false)}
        />
      )}
      <main>
        <header className="top">
          <button
            className="mobilemenu"
            aria-label="Open navigation"
            onClick={() => setMobile(true)}
          >
            <Menu size={20} />
          </button>
          <div className="breadcrumb">
            Workspace <span>/</span> <b>{page}</b>
          </div>
          <div className="topright">
            <span className="network">
              <i />
              {live ? "Connected RPC" : "Demo network"}
            </span>
            <button
              className="safechip"
              onClick={() => navigate("Safe Configuration")}
            >
              <Wallet size={16} />
              {short(live ? safe : safeDemo)}
              <ChevronDown size={14} />
            </button>
          </div>
        </header>
        <div className="content">
          <div className="notice">
            <Shield size={16} />
            <span>Experimental · Unaudited contracts · Testnet only</span>
            <b>{live ? "LIVE RPC" : "DEMO DATA"}</b>
          </div>
          <div className="heading">
            <motion.div
              key={page}
              initial={{ opacity: 0.8, y: 3 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.16 }}
            >
              <div className="eyebrow">TREASURY OPERATIONS</div>
              <h1>{page}</h1>
              <p>
                {
                  (
                    {
                      Overview:
                        "Your treasury policy and protection at a glance.",
                      "Spending Policies":
                        "Configure asset limits and cooldowns.",
                      Recipients:
                        "Manage the destinations permitted by treasury policy.",
                      "Transaction Simulator":
                        "Evaluate a proposed transfer against the current policy.",
                      Activity: "Review spending and policy changes.",
                      "Safe Configuration":
                        "Inspect a Safe and its guard configuration.",
                      "Security & Recovery":
                        "Review coverage and prepare a threshold-authorized recovery.",
                      Settings: "Manage console preferences.",
                    } as Record<string, string>
                  )[page]
                }
              </p>
            </motion.div>
            {page === "Overview" && (
              <Button onClick={() => navigate("Transaction Simulator")}>
                <Zap size={16} /> Simulate transaction
              </Button>
            )}
            {page === "Recipients" && (
              <button className="primary" onClick={() => openRecipient()}>
                <Plus size={16} /> Add recipient
              </button>
            )}
          </div>
          {notice && (
            <div role="status" className="message">
              {notice}
            </div>
          )}
          {error && !dialog && (
            <div role="alert" className="error">
              {error}
            </div>
          )}
          {page === "Overview" && (
            <>
              <div className="metrics">
                <div className="metric">
                  <div className="metriclabel">
                    <ShieldCheck size={18} /> Protection coverage
                  </div>
                  <strong>{live ? coverage : "Protected"}</strong>
                  <span>
                    {live
                      ? "RPC address inspection"
                      : "Both guard paths · demo"}
                  </span>
                </div>
                <div className="metric">
                  <div className="metriclabel">
                    <Wallet size={18} /> Owner threshold
                  </div>
                  <strong>
                    {live ? (liveInfo.split(" · ")[2] ?? "—") : "2 of 3"}
                  </strong>
                  <span>Safe signature requirement</span>
                </div>
                <div className="metric">
                  <div className="metriclabel">
                    <SlidersHorizontal size={18} /> Active policies
                  </div>
                  <strong>{assets.filter((a) => a.enabled).length}</strong>
                  <span>Configured assets</span>
                </div>
                <div className="metric">
                  <div className="metriclabel">
                    <Clock3 size={18} /> Cooldown
                  </div>
                  <strong>{live ? "See policies" : "1 active"}</strong>
                  <span>Across treasury assets</span>
                </div>
              </div>
              <div className="overviewgrid">
                <Panel
                  title="Daily spending capacity"
                  subtitle="Authorized amounts against daily limits"
                  action={<span className="period">UTC day</span>}
                >
                  {!assets.length ? (
                    empty
                  ) : (
                    <>
                      <div className="budget">
                        {assets.map((a, i) => {
                          const pct = a.daily
                            ? Number((a.spent * 100n) / a.daily)
                            : 0;
                          return (
                            <div className="budgetrow" key={a.address}>
                              <div className="budgettop">
                                <div className={"coin c" + i}>
                                  {i === 0 ? "Ξ" : "$"}
                                </div>
                                <div>
                                  <strong>{a.symbol}</strong>
                                  <small>
                                    {i === 0
                                      ? "Native asset"
                                      : "Example test token"}
                                  </small>
                                </div>
                                <b>{pct}%</b>
                              </div>
                              <div className="track">
                                <i
                                  style={{ width: Math.min(100, pct) + "%" }}
                                  className={i === 1 ? "blue" : ""}
                                />
                              </div>
                              <div className="budgetfoot">
                                <span>
                                  {fmt(a.spent, a.decimals)} {a.symbol} used
                                </span>
                                <span>
                                  {fmt(a.daily, a.decimals)} {a.symbol} limit
                                </span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                      <button
                        className="textbutton"
                        onClick={() => navigate("Spending Policies")}
                      >
                        View spending policies <ArrowRight size={15} />
                      </button>
                    </>
                  )}
                </Panel>
                <Panel
                  title="Guard coverage"
                  subtitle="Execution paths and installation status"
                >
                  <div className="coverage">
                    {[
                      ["Owner transactions", "Transaction guard"],
                      ["Module transactions", "Module guard"],
                    ].map(([a, b]) => (
                      <div className="coverrow" key={a}>
                        <div className="covericon">
                          <ShieldCheck size={20} />
                        </div>
                        <div>
                          <strong>{a}</strong>
                          <small>{b}</small>
                        </div>
                        <Pill warn={live}>{live ? "Review" : "Installed"}</Pill>
                      </div>
                    ))}
                  </div>
                  <button
                    className="textbutton"
                    onClick={() => navigate("Security & Recovery")}
                  >
                    Review security <ArrowRight size={15} />
                  </button>
                </Panel>
              </div>
              {!live && (
                <Panel
                  title="Spending history"
                  subtitle="Illustrative daily ETH spending · last seven UTC days"
                >
                  <SpendingHistory />
                </Panel>
              )}
              <Panel
                title="Recent activity"
                subtitle={
                  live
                    ? "No event index loaded"
                    : "Illustrative treasury events"
                }
                action={
                  <button
                    className="secondary"
                    onClick={() => navigate("Activity")}
                  >
                    View activity <ArrowRight size={15} />
                  </button>
                }
              >
                {entries.length ? timeline(entries.slice(0, 4)) : empty}
              </Panel>
            </>
          )}
          {page === "Spending Policies" && (
            <Panel
              title="Asset policies"
              subtitle="Amounts are expressed in asset units."
            >
              {assets.length ? (
                <div className="tablewrap">
                  <table>
                    <thead>
                      <tr>
                        {[
                          "Asset",
                          "Per transaction",
                          "Daily limit",
                          "Used",
                          "Remaining",
                          "Cooldown",
                          "Status",
                          "",
                        ].map((h, i) => (
                          <th key={i}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {assets.map((a, i) => (
                        <tr key={a.address}>
                          <td>
                            <b>{a.symbol}</b>
                          </td>
                          <td>{fmt(a.max, a.decimals)}</td>
                          <td>{fmt(a.daily, a.decimals)}</td>
                          <td>{fmt(a.spent, a.decimals)}</td>
                          <td>
                            {fmt(
                              a.daily > a.spent ? a.daily - a.spent : 0n,
                              a.decimals,
                            )}
                          </td>
                          <td>{a.cooldown.toString()}s</td>
                          <td>
                            <Pill>{a.enabled ? "Enabled" : "Disabled"}</Pill>
                          </td>
                          <td>
                            <button
                              className="secondary"
                              onClick={() => openAsset(i)}
                            >
                              Edit
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                empty
              )}
            </Panel>
          )}
          {page === "Recipients" && (
            <Panel
              title="Allowlist"
              subtitle="Inspect full destination addresses before proposing changes."
            >
              <input
                aria-label="Search recipients"
                placeholder="Search name or address"
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
              />
              {recipients
                .filter((r) =>
                  (r.label + r.address)
                    .toLowerCase()
                    .includes(filter.toLowerCase()),
                )
                .map((r) => (
                  <div className="listrow" key={r.address}>
                    <Users size={18} />
                    <div>
                      <strong>{r.label}</strong>
                      <code>{r.address}</code>
                    </div>
                    <button
                      className="secondary"
                      onClick={() =>
                        copy(r.address).then(() => setNotice("Address copied."))
                      }
                    >
                      <Copy size={15} /> Copy
                    </button>
                    <button
                      className="secondary"
                      onClick={() => openRecipient(r)}
                    >
                      Edit
                    </button>
                    <button
                      className="secondary"
                      onClick={() => removeRecipient(r)}
                    >
                      Remove
                    </button>
                  </div>
                ))}
              {!recipients.length && empty}
            </Panel>
          )}
          {page === "Transaction Simulator" && (
            <div className="overviewgrid">
              <Panel
                title="Transfer details"
                subtitle="Local policy evaluation"
              >
                <div className="formgrid">
                  <label>
                    Asset
                    <select
                      value={assetIndex}
                      onChange={(e) => setAssetIndex(+e.target.value)}
                    >
                      {assets.map((a, i) => (
                        <option key={a.address} value={i}>
                          {a.symbol}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Amount
                    <input
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                      inputMode="decimal"
                    />
                  </label>
                  <label className="wide">
                    Recipient address
                    <input
                      value={dest}
                      onChange={(e) => setDest(e.target.value)}
                    />
                  </label>
                  <label className="wide">
                    Execution route
                    <select
                      value={route}
                      onChange={(e) => setRoute(e.target.value)}
                    >
                      <option>Owner</option>
                      <option>Module</option>
                    </select>
                  </label>
                  {route === "Module" && (
                    <label className="wide">
                      Module address
                      <input
                        value={moduleAddress}
                        onChange={(e) => setModuleAddress(e.target.value)}
                        placeholder={
                          live ? "Module contract address" : demoModule
                        }
                      />
                      {!live && (
                        <small>Demo module {demoModule} · 1 ETH cap</small>
                      )}
                      {live && (
                        <button className="secondary" onClick={inspectModule}>
                          Read module permission
                        </button>
                      )}
                    </label>
                  )}
                </div>
                <button
                  disabled={!allowed}
                  className="primary"
                  onClick={prepare}
                >
                  {route === "Module"
                    ? "Export module invocation"
                    : "Prepare Safe payload"}{" "}
                  <ArrowRight size={16} />
                </button>
              </Panel>
              <Panel
                title="Policy evaluation"
                subtitle="Local estimate · no execution guarantee"
              >
                <div className={"result " + (allowed ? "" : "blocked")}>
                  {allowed
                    ? "CAN EXECUTE UNDER CURRENT POLICY"
                    : "BLOCKED BY POLICY"}
                </div>
                {result.checks.map(([name, ok]) => (
                  <div className="checkrow" key={name}>
                    <span>{name}</span>
                    {ok && valid ? <Check size={17} /> : <X size={17} />}
                  </div>
                ))}
                <div className="checkrow">
                  <span>Execution path</span>
                  {routeOK ? <Check size={17} /> : <X size={17} />}
                </div>
                {live && (
                  <button
                    className="secondary"
                    disabled={!valid || !asset || !snapshot}
                    onClick={simulateRpc}
                  >
                    Simulate guard pre-hook via RPC
                  </button>
                )}
                {live && rpcResult && (
                  <p role="status" className="muted">
                    {rpcResult}
                  </p>
                )}
                {valid && asset && (
                  <details>
                    <summary>Decoded transfer</summary>
                    <pre>
                      {JSON.stringify(
                        {
                          to: asset.address === native ? dest : asset.address,
                          value: (asset.address === native
                            ? quantity
                            : 0n
                          ).toString(),
                          data:
                            asset.address === native
                              ? "0x"
                              : transferCall(address(dest), quantity),
                          operation: 0,
                        },
                        null,
                        2,
                      )}
                    </pre>
                  </details>
                )}
                <p className="muted">
                  {!valid
                    ? "Invalid address or amount. "
                    : !routeOK
                      ? "Module permission or cap not satisfied. "
                      : live && !snapshot
                        ? "Load a policy snapshot first. "
                        : result.reason
                          ? "Blocked: " + result.reason + ". "
                          : ""}
                  Remaining{" "}
                  {asset ? fmt(result.remaining, asset.decimals) : "—"}{" "}
                  {asset?.symbol}.{" "}
                  {result.next > now
                    ? "Next eligible " +
                      new Date(Number(result.next) * 1000).toISOString()
                    : "Cooldown complete."}
                </p>
                {live && (
                  <details>
                    <summary>Simulate signed Safe execution</summary>
                    <p className="muted">
                      This sends the supplied signatures to your configured RPC
                      for eth_call. Use a trusted RPC. Nothing is broadcast.
                    </p>
                    <label>
                      Executor address
                      <input
                        value={executor}
                        onChange={(e) => setExecutor(e.target.value)}
                      />
                    </label>
                    <label>
                      Signed execTransaction calldata
                      <textarea
                        value={signedCall}
                        onChange={(e) => setSignedCall(e.target.value)}
                      />
                    </label>
                    <button className="secondary" onClick={simulateSigned}>
                      Run signed Safe simulation
                    </button>
                    {signedResult && <p role="status">{signedResult}</p>}
                  </details>
                )}
              </Panel>
            </div>
          )}
          {page === "Activity" && (
            <Panel
              title="Audit activity"
              subtitle={
                live
                  ? "Guard events from a bounded block range"
                  : "Demo events and local changes"
              }
              action={
                <button
                  className="secondary"
                  onClick={() =>
                    saveFile("activity.json", JSON.stringify(entries, null, 2))
                  }
                >
                  <Download size={15} /> JSON
                </button>
              }
            >
              {live && (
                <div className="formgrid">
                  <label>
                    From block
                    <input
                      value={fromBlock}
                      onChange={(e) => setFromBlock(e.target.value)}
                    />
                  </label>
                  <label>
                    To block
                    <input
                      value={toBlock}
                      onChange={(e) => setToBlock(e.target.value)}
                    />
                  </label>
                  <button className="secondary" onClick={loadEvents}>
                    Load event page
                  </button>
                </div>
              )}
              <input
                placeholder="Filter activity"
                aria-label="Filter activity"
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
              />
              {timeline(
                entries.filter((e) =>
                  (e.title + e.detail)
                    .toLowerCase()
                    .includes(filter.toLowerCase()),
                ),
              )}
              <button
                className="secondary"
                onClick={() =>
                  saveFile(
                    "activity.csv",
                    [
                      "Title,Detail,Time",
                      ...entries.map((e) =>
                        [e.title, e.detail, e.time]
                          .map((v) => '"' + v.replaceAll('"', '""') + '"')
                          .join(","),
                      ),
                    ].join("\n"),
                    "text/csv",
                  )
                }
              >
                Export CSV
              </button>
            </Panel>
          )}
          {page === "Safe Configuration" && (
            <Panel
              title="Inspect a Safe"
              subtitle="Read configuration at a single RPC block. Only Sepolia and local Anvil are supported."
            >
              <WalletConnection />
              <div className="formgrid">
                <label className="wide">
                  RPC URL
                  <input
                    disabled={live}
                    value={rpc}
                    placeholder="https://…"
                    onChange={(e) => setRpc(e.target.value)}
                  />
                </label>
                <label>
                  Safe address
                  <input
                    disabled={live}
                    value={safe}
                    onChange={(e) => setSafe(e.target.value)}
                  />
                </label>
                <label>
                  Guard address
                  <input
                    disabled={live}
                    value={guard}
                    onChange={(e) => setGuard(e.target.value)}
                  />
                </label>
              </div>
              <div className="actions">
                <button className="primary" onClick={inspect}>
                  Inspect configuration
                </button>
                <button className="secondary" onClick={resetDemo}>
                  Return to demo
                </button>
              </div>
              {liveInfo && (
                <p>
                  {liveInfo} · {status}
                </p>
              )}
              {live && inspection && (
                <details>
                  <summary>Owners and enabled modules</summary>
                  <h3>Owners</h3>
                  {inspection.owners.map((owner) => (
                    <p key={owner}>
                      <code>{owner}</code>
                    </p>
                  ))}
                  <h3>Enabled modules</h3>
                  {inspection.modules.length ? (
                    inspection.modules.map((module) => (
                      <p key={module}>
                        <code>{module}</code>
                      </p>
                    ))
                  ) : (
                    <p>No modules enabled.</p>
                  )}
                  {!inspection.modulesComplete && (
                    <p>Module list truncated at 1,000 entries.</p>
                  )}
                  <p>
                    Singleton <code>{inspection.singleton}</code>
                  </p>
                  <p>
                    Guard code hash <code>{inspection.guardCodeHash}</code>
                  </p>
                </details>
              )}
              {live && !guard && status === "Guard not installed" && (
                <button className="primary" onClick={deployGuardPayload}>
                  Prepare guard deployment
                </button>
              )}
              {live && !!guard && status === "Guard not installed" && (
                <div className="actions">
                  <button
                    className="secondary"
                    onClick={() => installPayload("module")}
                  >
                    Prepare module guard installation
                  </button>
                  <button
                    className="secondary"
                    onClick={() => installPayload("transaction")}
                  >
                    Prepare transaction guard installation
                  </button>
                </div>
              )}
              {live && status === "Module guard only" && (
                <button
                  className="secondary"
                  onClick={() => installPayload("transaction")}
                >
                  Prepare transaction guard installation
                </button>
              )}
              {live && status === "Both addresses match" && (
                <>
                  <div className="formgrid">
                    <label>
                      Asset address (zero for ETH)
                      <input
                        value={readAsset}
                        onChange={(e) => setReadAsset(e.target.value)}
                      />
                    </label>
                    <label>
                      Recipient address
                      <input
                        value={readRecipient}
                        onChange={(e) => setReadRecipient(e.target.value)}
                      />
                    </label>
                  </div>
                  <button className="secondary" onClick={loadPolicy}>
                    Read policy snapshot
                  </button>
                  <p className="muted">{snapshot}</p>
                </>
              )}
              <p className="muted">
                Inspect existing allowances and enabled modules independently.
                Address matches do not establish bytecode authenticity.
              </p>
            </Panel>
          )}
          {page === "Security & Recovery" && (
            <Panel
              title="Protection and recovery"
              subtitle="Guard coverage is limited to supported Safe execution paths."
            >
              <div className="coverrow">
                <ShieldCheck />
                <strong>{coverage}</strong>
              </div>
              <p className="muted">
                Existing token allowances, operator permissions and external
                transfers can bypass the guard. A broken guard may prevent
                recovery. Removing either guard reduces coverage.
              </p>
              <button
                className="secondary"
                onClick={() => setDialog("recovery")}
              >
                Prepare guard removal
              </button>
              {live && status === "Both addresses match" && (
                <>
                  <h3>Module asset permission</h3>
                  <div className="formgrid">
                    <label>
                      Module address
                      <input
                        value={moduleInput}
                        onChange={(e) => setModuleInput(e.target.value)}
                      />
                    </label>
                    <label>
                      Asset address
                      <input
                        value={moduleAsset}
                        onChange={(e) => setModuleAsset(e.target.value)}
                      />
                    </label>
                    <label>
                      Cap in base units
                      <input
                        value={moduleCap}
                        onChange={(e) => setModuleCap(e.target.value)}
                      />
                    </label>
                  </div>
                  <button className="secondary" onClick={moduleProposal}>
                    Prepare asset permission
                  </button>
                  <button
                    className="secondary"
                    onClick={() => {
                      try {
                        setPayload(
                          exportPayload(
                            address(guard),
                            0n,
                            policyCall("setModule", [
                              address(moduleInput),
                              { enabled: true },
                            ]),
                          ),
                        );
                        setNotice("Module enablement proposal prepared.");
                      } catch (e) {
                        setError(String(e));
                      }
                    }}
                  >
                    Prepare module enablement
                  </button>
                </>
              )}
            </Panel>
          )}
          {page === "Settings" && (
            <Panel title="Appearance and environment">
              <div className="listrow">
                <strong>Light appearance</strong>
                <input
                  type="checkbox"
                  checked={light}
                  onChange={(e) => setLight(e.target.checked)}
                />
              </div>
              <button className="secondary" onClick={resetDemo}>
                Reset demo state
              </button>
            </Panel>
          )}
          {payload && (
            <Panel
              title="Prepared Safe transaction"
              subtitle="Import this payload into your Safe signing workflow. No transaction has been submitted."
            >
              <pre>{payload}</pre>
              <div className="actions">
                {live &&
                  !payload.includes('"executionRoute"') &&
                  !payload.includes('"contract-deployment"') && (
                    <button className="secondary" onClick={buildSigningData}>
                      Build Safe signing data
                    </button>
                  )}
                <button
                  className="secondary"
                  onClick={() =>
                    copy(payload).then(() => setNotice("Payload copied."))
                  }
                >
                  <Copy size={15} /> Copy
                </button>
                <button
                  className="secondary"
                  onClick={() => saveFile("safe-transaction.json", payload)}
                >
                  <Download size={15} /> Export
                </button>
              </div>
            </Panel>
          )}
          <footer>
            TreasuryGuard{" "}
            <span>
              Experimental security console · Independent audit required
            </span>
          </footer>
        </div>
      </main>
      <Dialog.Root
        open={!!dialog}
        onOpenChange={(open) => {
          if (!open) close();
        }}
      >
        <Dialog.Portal>
          <Dialog.Overlay className="overlay" />
          <Dialog.Content className="dialog" aria-describedby={undefined}>
            <div className="panelhead">
              <Dialog.Title>
                {dialog === "asset"
                  ? "Edit asset policy"
                  : dialog === "recipient"
                    ? editingRecipient
                      ? "Edit recipient"
                      : "Add recipient"
                    : "Confirm guard removal"}
              </Dialog.Title>
              <button
                autoFocus
                className="secondary"
                aria-label="Close dialog"
                onClick={close}
              >
                <X size={16} />
              </button>
            </div>
            {dialog === "asset" && (
              <>
                <p>
                  Current maximum{" "}
                  {fmt(assets[editIndex].max, assets[editIndex].decimals)}{" "}
                  {assets[editIndex].symbol} · daily{" "}
                  {fmt(assets[editIndex].daily, assets[editIndex].decimals)}
                </p>
                <label>
                  Asset enabled
                  <input
                    type="checkbox"
                    checked={enabled}
                    onChange={(e) => setEnabled(e.target.checked)}
                  />
                </label>
                <label>
                  Maximum transfer
                  <input value={max} onChange={(e) => setMax(e.target.value)} />
                </label>
                <label>
                  Daily limit
                  <input
                    value={daily}
                    onChange={(e) => setDaily(e.target.value)}
                  />
                </label>
                <label>
                  Cooldown in seconds
                  <input
                    value={cool}
                    onChange={(e) => setCool(e.target.value)}
                  />
                </label>
                <button className="primary" onClick={submitAsset}>
                  Prepare policy change
                </button>
              </>
            )}
            {dialog === "recipient" && (
              <>
                <label>
                  Address
                  <input
                    disabled={editingRecipient}
                    value={formAddress}
                    onChange={(e) => setFormAddress(e.target.value)}
                  />
                </label>
                {live &&
                  inspection?.chainId === 11155111 &&
                  !editingRecipient && (
                    <>
                      <label>
                        Sepolia ENS name
                        <input
                          value={ensName}
                          onChange={(e) => setEnsName(e.target.value)}
                        />
                      </label>
                      <button className="secondary" onClick={resolveName}>
                        Resolve ENS address
                      </button>
                      {ensResult && <p role="status">{ensResult}</p>}
                    </>
                  )}
                <label>
                  Local label
                  <input
                    value={label}
                    onChange={(e) => setLabel(e.target.value)}
                  />
                </label>
                <label>
                  Optional cap in {asset?.symbol ?? "ETH"}
                  <input value={cap} onChange={(e) => setCap(e.target.value)} />
                </label>
                <button className="primary" onClick={submitRecipient}>
                  Prepare recipient change
                </button>
              </>
            )}
            {(dialog === "asset" || dialog === "recipient") && (
              <>
                <p className="muted">
                  Required Safe approvals{" "}
                  {live
                    ? (inspection?.threshold.toString() ?? "Unknown")
                    : "2 of 3 (demo)"}
                </p>
                {preview && (
                  <details>
                    <summary>Proposed calldata</summary>
                    <pre>{preview}</pre>
                  </details>
                )}
                {live && (
                  <button
                    className="secondary"
                    disabled={!preview}
                    onClick={simulatePreview}
                  >
                    Simulate policy pre-hook
                  </button>
                )}
                {previewResult && (
                  <p role="status" className="muted">
                    {previewResult}
                  </p>
                )}
              </>
            )}
            {dialog === "recovery" && (
              <>
                <p>
                  Removing a guard reduces protection. Removing the transaction
                  guard leaves owner transfers unrestricted. Removing the module
                  guard leaves module execution unprotected.
                </p>
                <label>
                  Guard to remove
                  <select
                    value={removalRoute}
                    onChange={(e) =>
                      setRemovalRoute(
                        e.target.value as "transaction" | "module",
                      )
                    }
                  >
                    <option value="transaction">Transaction guard</option>
                    <option value="module">Module guard</option>
                  </select>
                </label>
                <button
                  className="danger"
                  onClick={() => {
                    const target = live ? address(safe) : address(safeDemo);
                    setPayload(
                      exportPayload(
                        target,
                        0n,
                        encodeFunctionData({
                          abi: safeAbi,
                          functionName:
                            removalRoute === "transaction"
                              ? "setGuard"
                              : "setModuleGuard",
                          args: [native],
                        }),
                      ),
                    );
                    setNotice(
                      "Guard removal payload prepared. Verify destination and selector before signing.",
                    );
                    close();
                  }}
                >
                  Confirm preparation
                </button>
              </>
            )}
            {error && (
              <p role="alert" className="error">
                {error}
              </p>
            )}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}
