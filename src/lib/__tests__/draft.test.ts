import { describe, it, expect, beforeEach } from "vitest";
import { clearAllPmbDrafts } from "../draft";

describe("clearAllPmbDrafts", () => {
  const store = new Map<string, string>();

  const mockStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => {
      store.set(k, v);
    },
    removeItem: (k: string) => {
      store.delete(k);
    },
    clear: () => {
      store.clear();
    },
    key: (i: number) => Array.from(store.keys())[i] ?? null,
    get length() {
      return store.size;
    },
  };

  beforeEach(() => {
    store.clear();
    // @ts-expect-error mock environment
    globalThis.window = { localStorage: mockStorage };
    globalThis.localStorage = mockStorage as unknown as Storage;
  });

  it("menghapus semua key yang diawali 'pmb_' dan mempertahankan key lain", () => {
    mockStorage.setItem("pmb_anc_draft_123", "data-anc");
    mockStorage.setItem("pmb_imunisasi_draft_456", "data-imunisasi");
    mockStorage.setItem("pmb_kb_draft_789", "data-kb");
    mockStorage.setItem("pmb_umum_draft_abc", "data-umum");
    mockStorage.setItem("other_setting", "tetap-ada");

    clearAllPmbDrafts();

    expect(mockStorage.getItem("pmb_anc_draft_123")).toBeNull();
    expect(mockStorage.getItem("pmb_imunisasi_draft_456")).toBeNull();
    expect(mockStorage.getItem("pmb_kb_draft_789")).toBeNull();
    expect(mockStorage.getItem("pmb_umum_draft_abc")).toBeNull();
    expect(mockStorage.getItem("other_setting")).toBe("tetap-ada");
  });
});
