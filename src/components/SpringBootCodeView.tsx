import { useState } from 'react';
import { Check, Copy, Download } from 'lucide-react';
import { SPRING_BOOT_FILES } from '../data/springBootFiles';

export function SpringBootCodeView() {
  const [activeFile, setActiveFile] = useState(SPRING_BOOT_FILES[0].filename);
  const [copied, setCopied] = useState(false);

  const currentFile =
    SPRING_BOOT_FILES.find((file) => file.filename === activeFile) ?? SPRING_BOOT_FILES[0];

  const handleCopy = async () => {
    await navigator.clipboard.writeText(currentFile.code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleDownload = () => {
    const blob = new Blob([currentFile.code], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = currentFile.filename;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-8">
      <section className="border-b border-neutral-200 pb-6">
        <h1 className="text-3xl font-semibold tracking-tight text-neutral-900 text-balance">
          Spring Boot Source Files
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-neutral-600">
          Copy-ready Java classes that match the exact JSON schema, endpoints, and HTTP status
          codes tested in this workspace.
        </p>
      </section>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <aside className="space-y-6 lg:col-span-4">
          <div>
            <h2 className="mb-3 text-xs font-medium text-neutral-500">Project Files</h2>
            <div className="divide-y divide-neutral-200 overflow-hidden rounded-lg border border-neutral-200 bg-white">
              {SPRING_BOOT_FILES.map((file) => {
                const active = file.filename === activeFile;
                return (
                  <button
                    key={file.filename}
                    type="button"
                    onClick={() => {
                      setActiveFile(file.filename);
                      setCopied(false);
                    }}
                    className={`w-full px-4 py-3 text-left transition-colors ${
                      active
                        ? 'bg-neutral-50 text-neutral-900'
                        : 'text-neutral-700 hover:bg-neutral-50/70'
                    }`}
                  >
                    <p
                      className={`font-mono text-xs font-medium ${
                        active ? 'text-[#008566]' : 'text-neutral-900'
                      }`}
                    >
                      {file.filename}
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-neutral-500">
                      {file.summary}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="rounded-lg border border-neutral-200 bg-white p-4">
            <h3 className="text-xs font-semibold text-neutral-900">Quick Start</h3>
            <ol className="mt-3 space-y-2.5 text-xs leading-relaxed text-neutral-600">
              <li>1. Place the Java files into your Spring Boot package directory.</li>
              <li>
                2. Start the app with{' '}
                <code className="rounded bg-neutral-100 px-1.5 py-0.5 font-mono text-neutral-900">
                  ./mvnw spring-boot:run
                </code>
                .
              </li>
              <li>
                3. Run unit tests using{' '}
                <code className="rounded bg-neutral-100 px-1.5 py-0.5 font-mono text-neutral-900">
                  ./mvnw test
                </code>
                .
              </li>
            </ol>
          </div>
        </aside>

        <section className="lg:col-span-8">
          <div className="overflow-hidden rounded-lg border border-neutral-200 bg-white">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-200 px-5 py-3.5">
              <div className="min-w-0">
                <p className="font-mono text-xs font-medium text-neutral-900">
                  {currentFile.filename}
                </p>
                <p className="truncate font-mono text-[11px] text-neutral-500">
                  {currentFile.packagePath}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1.5 rounded-md border border-neutral-200 bg-white px-3 py-1.5 text-xs font-medium text-neutral-700 transition-colors hover:bg-neutral-50 whitespace-nowrap shrink-0"
                >
                  {copied ? (
                    <Check className="h-3.5 w-3.5 text-[#008566]" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  {copied ? 'Copied' : 'Copy Code'}
                </button>
                <button
                  type="button"
                  onClick={handleDownload}
                  className="inline-flex items-center gap-1.5 rounded-md bg-neutral-900 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-neutral-800 whitespace-nowrap shrink-0"
                >
                  <Download className="h-3.5 w-3.5" />
                  Download
                </button>
              </div>
            </div>
            <pre className="max-h-[600px] overflow-auto bg-neutral-50/70 p-5 font-mono text-xs leading-relaxed text-neutral-800">
              {currentFile.code}
            </pre>
          </div>
        </section>
      </div>
    </div>
  );
}
