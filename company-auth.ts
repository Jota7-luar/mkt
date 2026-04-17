import type { DashboardFilters } from "@/lib/dashboard-filters";
import type { DashboardReportRecord } from "@/lib/dashboard-persistence";
import type { UploadState } from "@/types/spreadsheet";

export type CompanyAccount = {
  id: string;
  companyName: string;
  ownerName: string;
  email: string;
  password: string;
  createdAt: string;
};

export type CompanySession = {
  accountId: string;
  createdAt: string;
};

export type RegisterCompanyInput = {
  companyName: string;
  ownerName: string;
  email: string;
  password: string;
};

export type LoginCompanyInput = {
  email: string;
  password: string;
};

export type CompanyWorkspaceState = {
  datasets: UploadState;
  filters: DashboardFilters;
  reports: DashboardReportRecord[];
};

const COMPANY_ACCOUNTS_STORAGE_KEY = "mr-mkt:company-accounts:v1";
const COMPANY_SESSION_STORAGE_KEY = "mr-mkt:company-session:v1";

function canUseStorage() {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isString(value: unknown): value is string {
  return typeof value === "string";
}

function normalizeEmail(value: string) {
  return value.trim().toLowerCase();
}

function sanitizeAccount(value: unknown): CompanyAccount | null {
  if (!isRecord(value)) {
    return null;
  }

  if (
    !isString(value.id) ||
    !isString(value.companyName) ||
    !isString(value.ownerName) ||
    !isString(value.email) ||
    !isString(value.password) ||
    !isString(value.createdAt)
  ) {
    return null;
  }

  return {
    id: value.id,
    companyName: value.companyName,
    ownerName: value.ownerName,
    email: normalizeEmail(value.email),
    password: value.password,
    createdAt: value.createdAt,
  };
}

function sanitizeSession(value: unknown): CompanySession | null {
  if (!isRecord(value) || !isString(value.accountId) || !isString(value.createdAt)) {
    return null;
  }

  return {
    accountId: value.accountId,
    createdAt: value.createdAt,
  };
}

function saveAccounts(accounts: CompanyAccount[]) {
  if (!canUseStorage()) {
    return;
  }

  window.localStorage.setItem(COMPANY_ACCOUNTS_STORAGE_KEY, JSON.stringify(accounts));
}

function createId() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }

  return `company-${Date.now()}`;
}

export function loadCompanyAccounts() {
  if (!canUseStorage()) {
    return [] as CompanyAccount[];
  }

  try {
    const rawValue = window.localStorage.getItem(COMPANY_ACCOUNTS_STORAGE_KEY);

    if (!rawValue) {
      return [] as CompanyAccount[];
    }

    const parsed = JSON.parse(rawValue) as unknown;

    if (!Array.isArray(parsed)) {
      return [] as CompanyAccount[];
    }

    return parsed
      .map((item) => sanitizeAccount(item))
      .filter((item): item is CompanyAccount => item !== null);
  } catch {
    return [] as CompanyAccount[];
  }
}

export function getCompanyAccountById(accountId: string) {
  return loadCompanyAccounts().find((account) => account.id === accountId) ?? null;
}

export function createCompanySession(accountId: string) {
  if (!canUseStorage()) {
    return;
  }

  const payload: CompanySession = {
    accountId,
    createdAt: new Date().toISOString(),
  };

  window.localStorage.setItem(COMPANY_SESSION_STORAGE_KEY, JSON.stringify(payload));
}

export function clearCompanySession() {
  if (!canUseStorage()) {
    return;
  }

  window.localStorage.removeItem(COMPANY_SESSION_STORAGE_KEY);
}

export function loadCompanySession() {
  if (!canUseStorage()) {
    return null;
  }

  try {
    const rawValue = window.localStorage.getItem(COMPANY_SESSION_STORAGE_KEY);

    if (!rawValue) {
      return null;
    }

    return sanitizeSession(JSON.parse(rawValue));
  } catch {
    return null;
  }
}

export function loadCurrentCompanyAccount() {
  const session = loadCompanySession();

  if (!session) {
    return null;
  }

  return getCompanyAccountById(session.accountId);
}

export function registerCompanyAccount(input: RegisterCompanyInput) {
  const companyName = input.companyName.trim();
  const ownerName = input.ownerName.trim();
  const email = normalizeEmail(input.email);
  const password = input.password.trim();

  if (!companyName || !ownerName || !email || !password) {
    return {
      account: null,
      error: "Preencha nome da empresa, responsavel, email e senha para continuar.",
    };
  }

  if (!email.includes("@")) {
    return {
      account: null,
      error: "Informe um email valido para cadastrar a empresa.",
    };
  }

  if (password.length < 6) {
    return {
      account: null,
      error: "A senha precisa ter pelo menos 6 caracteres neste MVP.",
    };
  }

  const accounts = loadCompanyAccounts();
  const alreadyExists = accounts.some((account) => normalizeEmail(account.email) === email);

  if (alreadyExists) {
    return {
      account: null,
      error: "Ja existe uma empresa cadastrada com este email.",
    };
  }

  const account: CompanyAccount = {
    id: createId(),
    companyName,
    ownerName,
    email,
    password,
    createdAt: new Date().toISOString(),
  };

  saveAccounts([...accounts, account]);
  createCompanySession(account.id);

  return {
    account,
    error: null,
  };
}

export function loginCompanyAccount(input: LoginCompanyInput) {
  const email = normalizeEmail(input.email);
  const password = input.password.trim();

  if (!email || !password) {
    return {
      account: null,
      error: "Informe email e senha para entrar no painel.",
    };
  }

  const account = loadCompanyAccounts().find(
    (item) => normalizeEmail(item.email) === email && item.password === password,
  );

  if (!account) {
    return {
      account: null,
      error: "Email ou senha invalidos. Revise os dados e tente novamente.",
    };
  }

  createCompanySession(account.id);

  return {
    account,
    error: null,
  };
}
