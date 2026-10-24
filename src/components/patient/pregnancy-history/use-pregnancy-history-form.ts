import { useState, useEffect, useTransition } from "react";
import { useForm, useWatch, type Resolver } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { pregnancyHistorySchema } from "@/lib/validation/riwayat-kehamilan";
import {
  createPregnancyHistoryAction,
  updatePregnancyHistoryAction,
  type PregnancyHistoryRecordItem,
  type PregnancyHistoryActionState,
} from "@/app/bidan/pasien/[id]/riwayat-kehamilan/actions";
import type { HasilKehamilan } from "@/lib/pregnancy-history-utils";
import type { PregnancyHistoryFormValues } from "./pregnancy-history-types";

interface UsePregnancyHistoryFormProps {
  isOpen: boolean;
  onClose: () => void;
  patientId: string;
  patientTahunLahir?: number;
  initialData?: PregnancyHistoryRecordItem | null;
  onSuccess?: (savedRecord: PregnancyHistoryRecordItem) => void;
  onSaveDraft?: (draftRecord: PregnancyHistoryRecordItem) => void;
}

export function usePregnancyHistoryForm({
  isOpen,
  onClose,
  patientId,
  patientTahunLahir,
  initialData,
  onSuccess,
  onSaveDraft,
}: UsePregnancyHistoryFormProps) {
  const [isPending, startTransition] = useTransition();
  const [serverState, setServerState] = useState<PregnancyHistoryActionState>({});

  const isEdit = Boolean(initialData);
  const [stage, setStage] = useState<1 | 2>(isEdit ? 2 : 1);
  const [changeNotification, setChangeNotification] = useState<string | null>(null);

  const [prevData, setPrevData] = useState(initialData);
  const [prevIsOpen, setPrevIsOpen] = useState(isOpen);
  if (isOpen !== prevIsOpen || initialData !== prevData) {
    setPrevIsOpen(isOpen);
    setPrevData(initialData);
    setStage(initialData ? 2 : 1);
    setChangeNotification(null);
    setServerState({});
  }

  const {
    register,
    handleSubmit,
    control,
    reset,
    setValue,
    formState: { errors },
  } = useForm<PregnancyHistoryFormValues>({
    resolver: zodResolver(
      pregnancyHistorySchema,
    ) as unknown as Resolver<PregnancyHistoryFormValues>,
    defaultValues: {
      tahun: initialData ? String(initialData.tahun) : "",
      hasil: initialData?.hasil || "LAHIR_HIDUP",
      usiaKehamilanMinggu: initialData?.usiaKehamilanMinggu
        ? String(initialData.usiaKehamilanMinggu)
        : "",
      kembar: initialData ? initialData.kembar : false,
      beratLahirGram: initialData?.beratLahirGram
        ? String(initialData.beratLahirGram)
        : "",
      caraPersalinan: initialData?.caraPersalinan || undefined,
      penolong: initialData?.penolong || undefined,
      masalah: initialData?.masalah || "",
      tahunLahirPasien: patientTahunLahir,
    },
  });

  useEffect(() => {
    if (isOpen) {
      reset({
        tahun: initialData ? String(initialData.tahun) : "",
        hasil: initialData?.hasil || "LAHIR_HIDUP",
        usiaKehamilanMinggu: initialData?.usiaKehamilanMinggu
          ? String(initialData.usiaKehamilanMinggu)
          : "",
        kembar: initialData ? initialData.kembar : false,
        beratLahirGram: initialData?.beratLahirGram
          ? String(initialData.beratLahirGram)
          : "",
        caraPersalinan: initialData?.caraPersalinan || undefined,
        penolong: initialData?.penolong || undefined,
        masalah: initialData?.masalah || "",
        tahunLahirPasien: patientTahunLahir,
      });
    }
  }, [isOpen, initialData, patientTahunLahir, reset]);

  const watchedHasil = useWatch({ control, name: "hasil" });
  const watchedUsia = useWatch({ control, name: "usiaKehamilanMinggu" });

  const isKeguguran = watchedHasil === "KEGUGURAN";
  const isLahirHidup = watchedHasil === "LAHIR_HIDUP";
  const usiaNum = watchedUsia ? parseInt(watchedUsia, 10) : 0;
  const showKeguguranWarning = isKeguguran && !isNaN(usiaNum) && usiaNum >= 20;

  const handleSelectHasil = (newHasil: HasilKehamilan) => {
    setValue("hasil", newHasil);
    if (newHasil === "KEGUGURAN") {
      setValue("kembar", false);
      setValue("beratLahirGram", "");
      setValue("caraPersalinan", undefined);
      setValue("penolong", undefined);
    }
    setChangeNotification(null);
    setStage(2);
  };

  const onSubmit = (data: PregnancyHistoryFormValues) => {
    if (onSaveDraft) {
      const draftRecord: PregnancyHistoryRecordItem = {
        id: initialData?.id || crypto.randomUUID(),
        patientId,
        tahun: parseInt(data.tahun, 10),
        hasil: data.hasil,
        usiaKehamilanMinggu: data.usiaKehamilanMinggu
          ? parseInt(data.usiaKehamilanMinggu, 10)
          : null,
        kembar: Boolean(data.kembar),
        beratLahirGram:
          data.hasil !== "KEGUGURAN" && data.beratLahirGram
            ? parseInt(data.beratLahirGram, 10)
            : null,
        caraPersalinan:
          data.hasil !== "KEGUGURAN" && data.caraPersalinan
            ? data.caraPersalinan
            : null,
        penolong:
          data.hasil !== "KEGUGURAN" && data.penolong
            ? data.penolong
            : null,
        masalah: data.masalah || null,
      };
      onSaveDraft(draftRecord);
      onClose();
      return;
    }

    startTransition(async () => {
      const formData = new FormData();
      formData.set("tahun", data.tahun);
      formData.set("hasil", data.hasil);
      if (data.usiaKehamilanMinggu) {
        formData.set("usiaKehamilanMinggu", data.usiaKehamilanMinggu);
      }
      if (data.hasil !== "KEGUGURAN") {
        if ("kembar" in data && data.kembar) formData.set("kembar", "true");
        if ("beratLahirGram" in data && data.beratLahirGram) {
          formData.set("beratLahirGram", data.beratLahirGram);
        }
        if ("caraPersalinan" in data && data.caraPersalinan) {
          formData.set("caraPersalinan", data.caraPersalinan);
        }
        if ("penolong" in data && data.penolong) {
          formData.set("penolong", data.penolong);
        }
      }
      if (data.masalah) formData.set("masalah", data.masalah);

      let result: PregnancyHistoryActionState;
      if (isEdit && initialData) {
        result = await updatePregnancyHistoryAction(
          initialData.id,
          patientId,
          {},
          formData,
        );
      } else {
        result = await createPregnancyHistoryAction(patientId, {}, formData);
      }

      if (result.success && result.data) {
        if (onSuccess) {
          onSuccess(result.data);
        }
        onClose();
      } else if (result) {
        setServerState(result);
      }
    });
  };

  const clientErrors = Object.values(errors)
    .map((e) => e?.message)
    .filter(Boolean) as string[];
  const allErrors = [...(serverState.errors || []), ...clientErrors];

  return {
    isEdit,
    isPending,
    serverState,
    stage,
    setStage,
    changeNotification,
    setChangeNotification,
    register,
    handleSubmit,
    errors,
    watchedHasil,
    isKeguguran,
    isLahirHidup,
    showKeguguranWarning,
    handleSelectHasil,
    onSubmit,
    allErrors,
  };
}
