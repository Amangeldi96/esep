import { useEffect, useRef, useState } from "react";
import { sendFile } from "./upload";

/** Жүктөлүп жаткан файлдар. Барактан чыгып кетсе да жүктөө уланат, аккаунт алмашса токтойт. */
export function useUploads(uid, onDone) {
  const [jobs, setJobs] = useState([]);
  const done = useRef(onDone);
  done.current = onDone;
  const stops = useRef(new Map());

  const drop = (id) => {
    stops.current.get(id)?.abort();
    stops.current.delete(id);
    setJobs((all) => all.filter((j) => j.id !== id));
  };
  const start = async (job) => {
    const stop = new AbortController();
    stops.current.set(job.id, stop);
    const set = (patch) => setJobs((all) => all.map((j) => (j.id === job.id ? { ...j, ...patch } : j)));
    set({ part: 0, error: null });
    try {
      const record = await sendFile(job.file, { signal: stop.signal, onProgress: (part) => set({ part }) });
      if (stop.signal.aborted) return;
      done.current(job.num, job.folder ? { ...record, folder: job.folder } : record);
      drop(job.id);
    } catch (e) {
      if (!stop.signal.aborted) set({ error: e.message });
    }
  };

  useEffect(() => () => {
    stops.current.forEach((s) => s.abort());
    stops.current.clear();
    setJobs([]);
  }, [uid]);

  return {
    jobs,
    add: (num, files, folder = "") => {
      const fresh = files.map((file) => ({ id: crypto.randomUUID(), num, file, folder, part: 0, error: null }));
      setJobs((all) => [...all, ...fresh]);
      fresh.forEach(start);
    },
    retry: start,
    drop,
    dropAll: (num) => jobs.filter((j) => j.num === num).forEach((j) => drop(j.id))
  };
}
