"use client";

import React, { useState, useMemo, useCallback, useRef, useEffect } from "react";
import {
  UploadCloud,
  Files,
  BrainCircuit,
  KeyRound,
  Lock,
  Unlock,
  Copy,
  BarChartHorizontal,
  List,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Sparkles,
  Download,
} from "lucide-react";
import { Bar, BarChart, CartesianGrid, XAxis, YAxis, ResponsiveContainer, Tooltip } from "recharts";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  CardFooter,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { AgriSecureLogo } from "./logo";
import type { ChartConfig } from "@/components/ui/chart";
import { Badge } from "@/components/ui/badge";

// Types
type LogLevel = "INFO" | "SUCCESS" | "FAILURE";
type Log = {
  timestamp: string;
  level: LogLevel;
  message: string;
};
type DataSummary = {
  fileName: string;
  fileSize: number;
  originalRows: number;
  cleanedRows: number;
  removedRows: number;
  imputedValues: number;
};
type PerformanceMetrics = {
  encryptionTime: number | null;
  decryptionTime: number | null;
};
type EncryptedObject = {
  data: string;
  metadata: {
    timestamp: string;
    hash: string;
    keyId: string;
  };
};

const chartConfig = {
  original: { label: "Original (bytes)", color: "hsl(var(--secondary))" },
  encrypted: { label: "Encrypted (bytes)", color: "hsl(var(--primary))" },
  encryptionTime: { label: "Encryption (ms)", color: "hsl(var(--accent))" },
  decryptionTime: { label: "Decryption (ms)", color: "hsl(var(--primary))" },
} satisfies ChartConfig;

// Helper Functions
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const formatBytes = (bytes: number, decimals = 2) => {
  if (bytes === 0) return "0 Bytes";
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ["Bytes", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + " " + sizes[i];
};

export default function PageClient() {
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  // State
  const [file, setFile] = useState<File | null>(null);
  const [cleanedData, setCleanedData] = useState<string[][] | null>(null);
  const [dataSummary, setDataSummary] = useState<DataSummary | null>(null);
  const [generatedKey, setGeneratedKey] = useState<string | null>(null);
  const [encryptionInputKey, setEncryptionInputKey] = useState("");
  const [decryptionInputKey, setDecryptionInputKey] = useState("");
  const [encryptedObject, setEncryptedObject] = useState<EncryptedObject | null>(null);
  const [decryptedData, setDecryptedData] = useState<string[][] | null>(null);
  const [logs, setLogs] = useState<Log[]>([]);
  const [performance, setPerformance] = useState<PerformanceMetrics>({ encryptionTime: null, decryptionTime: null });
  const [isLoading, setIsLoading] = useState(false);
  const [currentView, setCurrentView] = useState<"summary" | "encrypted" | "decrypted">("summary");

  const addLog = useCallback((level: LogLevel, message: string) => {
    const timestamp = new Date().toISOString();
    setLogs((prev) => [{ timestamp, level, message }, ...prev]);
  }, []);

  useEffect(() => {
    addLog("INFO", "AgriSecure session started. Awaiting dataset.");
  }, [addLog]);

  const handleFileUpload = (selectedFile: File | null) => {
    if (selectedFile) {
      if (!selectedFile.name.endsWith(".csv")) {
        toast({
          variant: "destructive",
          title: "Invalid File Type",
          description: "Please upload a valid .csv file.",
        });
        addLog("FAILURE", `File upload failed: Invalid file type (${selectedFile.name}).`);
        return;
      }
      setFile(selectedFile);
      addLog("INFO", `File selected: ${selectedFile.name}`);
      handleDataProcessing(selectedFile);
    }
  };

  const handleDataProcessing = async (fileToProcess: File) => {
    setIsLoading(true);
    setCurrentView("summary");
    setCleanedData(null);
    setEncryptedObject(null);
    setDecryptedData(null);
    setGeneratedKey(null);
    setEncryptionInputKey("");
    setDecryptionInputKey("");
    
    addLog("INFO", "Starting data cleaning and preprocessing...");
    await sleep(1000); // Simulate processing time

    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target?.result as string;
      const allRows = text.split(/\r\n|\n/).map((row) => row.split(","));
      const header = allRows.shift() || [];
      
      let imputedValues = 0;
      const processedData = allRows
        .filter((row) => row.length === header.length && row.some((cell) => cell.trim() !== ""))
        .map((row) =>
          row.map((cell) => {
            if (cell.trim() === "") {
              imputedValues++;
              return "N/A";
            }
            return cell.trim();
          })
        );
      
      processedData.unshift(header);

      const summary: DataSummary = {
        fileName: fileToProcess.name,
        fileSize: fileToProcess.size,
        originalRows: allRows.length,
        cleanedRows: processedData.length -1,
        removedRows: allRows.length - (processedData.length -1),
        imputedValues,
      };

      setCleanedData(processedData);
      setDataSummary(summary);
      setIsLoading(false);
      addLog("SUCCESS", `Data from ${summary.fileName} processed successfully.`);
      toast({ title: "Data Processed", description: "The dataset has been cleaned and is ready for encryption." });
    };
    reader.onerror = () => {
        addLog("FAILURE", `Error reading file ${fileToProcess.name}.`);
        setIsLoading(false);
    }
    reader.readAsText(fileToProcess);
  };

  const handleGenerateKey = async () => {
    setIsLoading(true);
    addLog("INFO", "Generating new symmetric key...");
    await sleep(500);
    // In a real app, this would be a call to a secure backend service.
    const newKey = Array.from(crypto.getRandomValues(new Uint8Array(32)))
        .map((b) => b.toString(16).padStart(2, "0"))
        .join("");
    setGeneratedKey(newKey);
    setEncryptionInputKey(newKey);
    setDecryptionInputKey("");
    setIsLoading(false);
    addLog("SUCCESS", "New symmetric key generated and ready for use.");
    toast({ title: "Key Generated", description: "A new secure key has been created." });
  };
  
  const handleCopyKey = (key: string | null) => {
      if(!key) return;
      navigator.clipboard.writeText(key);
      toast({ title: "Key Copied", description: "The key has been copied to your clipboard." });
  }

  const handleEncryption = async () => {
    if (!cleanedData || !encryptionInputKey) {
        toast({ variant: "destructive", title: "Encryption Failed", description: "Cleaned data and a key are required." });
        return;
    }
    if(!generatedKey || encryptionInputKey !== generatedKey){
        toast({ variant: "destructive", title: "Invalid Key", description: "Please use the generated key for encryption." });
        addLog("FAILURE", "Encryption failed: An incorrect key was provided.");
        return;
    }

    setIsLoading(true);
    addLog("INFO", "Encrypting dataset...");
    const startTime = performance.now();
    await sleep(1500);

    // Simulate encryption (Base64 encoding)
    const dataString = JSON.stringify(cleanedData);
    const encryptedData = btoa(unescape(encodeURIComponent(dataString)));
    
    // Simulate metadata generation
    const newEncryptedObject: EncryptedObject = {
        data: encryptedData,
        metadata: {
            timestamp: new Date().toISOString(),
            hash: Array.from(crypto.getRandomValues(new Uint8Array(8))).map(b => b.toString(16).padStart(2, '0')).join(''),
            keyId: generatedKey.substring(0, 8),
        },
    };
    
    setEncryptedObject(newEncryptedObject);
    const endTime = performance.now();
    setPerformance(p => ({...p, encryptionTime: endTime - startTime}));
    setIsLoading(false);
    setCurrentView("encrypted");
    setDecryptedData(null);
    addLog("SUCCESS", `Dataset encrypted. Key ID: ${newEncryptedObject.metadata.keyId}, Hash: ${newEncryptedObject.metadata.hash}.`);
    toast({ title: "Encryption Successful", description: "The dataset has been securely encrypted." });
  };

  const handleDecryption = async () => {
    if (!encryptedObject || !decryptionInputKey) {
        toast({ variant: "destructive", title: "Decryption Failed", description: "Encrypted data and a key are required." });
        return;
    }
    
    setIsLoading(true);
    addLog("INFO", "Attempting to decrypt dataset...");
    const startTime = performance.now();
    await sleep(1500);

    if (decryptionInputKey !== generatedKey) {
        const endTime = performance.now();
        setPerformance(p => ({...p, decryptionTime: endTime - startTime}));
        addLog("FAILURE", "Decryption failed: Invalid key provided. Access denied.");
        toast({ variant: "destructive", title: "Access Denied / Invalid Key", description: "The provided key is incorrect. This attempt has been logged." });
        setIsLoading(false);
        return;
    }

    // Simulate decryption (Base64 decoding)
    const decryptedString = decodeURIComponent(escape(atob(encryptedObject.data)));
    const data = JSON.parse(decryptedString) as string[][];

    setDecryptedData(data);
    const endTime = performance.now();
    setPerformance(p => ({...p, decryptionTime: endTime - startTime}));
    setIsLoading(false);
    setCurrentView("decrypted");
    addLog("SUCCESS", "Dataset decrypted successfully.");
    toast({ title: "Decryption Successful", description: "The dataset has been restored to its original form." });
  };

  const downloadDecryptedData = () => {
    if (!decryptedData) return;
    const csvContent = "data:text/csv;charset=utf-8," + decryptedData.map(e => e.join(",")).join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `decrypted_${dataSummary?.fileName || 'data.csv'}`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    addLog("INFO", "Decrypted data downloaded.");
  }

  const performanceChartData = useMemo(() => [
    { name: "Performance", encryptionTime: performance.encryptionTime, decryptionTime: performance.decryptionTime }
  ], [performance]);

  const sizeChartData = useMemo(() => {
    if (!dataSummary) return [];
    const originalSize = dataSummary.fileSize;
    const encryptedSize = encryptedObject ? new Blob([JSON.stringify(encryptedObject)]).size : 0;
    return [{ name: "Data Size", original: originalSize, encrypted: encryptedSize }];
  }, [dataSummary, encryptedObject]);

  const renderCurrentView = () => {
    if (isLoading && !cleanedData) {
      return (
        <div className="flex flex-col items-center justify-center h-full min-h-[400px]">
          <BrainCircuit className="w-16 h-16 text-primary animate-pulse" />
          <p className="mt-4 text-lg font-semibold">Processing Dataset...</p>
          <p className="text-muted-foreground">Cleaning data and preparing for encryption.</p>
        </div>
      );
    }
    
    switch (currentView) {
      case "encrypted":
        return (
          <div className="p-6">
            <h3 className="font-headline text-lg font-semibold">Encrypted Data Object</h3>
            <p className="text-sm text-muted-foreground mb-4">This is a simulation of the securely stored object, including encrypted data and metadata.</p>
            <pre className="bg-muted p-4 rounded-lg w-full overflow-auto max-h-[400px]">
              <code className="font-code text-sm">{JSON.stringify(encryptedObject, null, 2)}</code>
            </pre>
          </div>
        );
      case "decrypted":
         return (
          <div className="p-6">
             <div className="flex justify-between items-center mb-4">
              <div>
                <h3 className="font-headline text-lg font-semibold">Decrypted Dataset</h3>
                <p className="text-sm text-muted-foreground">Data has been successfully decrypted and restored.</p>
              </div>
              <Button onClick={downloadDecryptedData} disabled={!decryptedData}>
                <Download className="mr-2 h-4 w-4" /> Download .csv
              </Button>
            </div>
            {decryptedData && (
              <div className="overflow-auto max-h-[400px] border rounded-lg">
                <Table>
                  <TableHeader>
                    <TableRow>
                      {decryptedData[0].map((header, i) => <TableHead key={i}>{header}</TableHead>)}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {decryptedData.slice(1, 11).map((row, i) => (
                      <TableRow key={i}>
                        {row.map((cell, j) => <TableCell key={j}>{cell}</TableCell>)}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
             {decryptedData && decryptedData.length > 11 && <p className="text-sm text-muted-foreground text-center mt-2">Showing first 10 rows of {decryptedData.length-1} total rows.</p>}
          </div>
        );
      case "summary":
      default:
        if (!cleanedData || !dataSummary) {
          return (
            <div className="flex flex-col items-center justify-center h-full text-center p-8 min-h-[400px]">
                <Files className="w-16 h-16 text-muted-foreground" />
                <h3 className="mt-4 text-lg font-semibold">Data View</h3>
                <p className="text-muted-foreground">Upload a dataset to see the summary and preview here.</p>
            </div>
          );
        }
        return (
          <div className="p-6">
            <h3 className="font-headline text-lg font-semibold">Dataset Summary & Preview</h3>
            <p className="text-sm text-muted-foreground mb-4">A summary of the cleaned dataset is shown below.</p>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6 text-sm">
                <div className="bg-muted p-3 rounded-lg"><p className="font-semibold">File Name</p><p className="truncate">{dataSummary.fileName}</p></div>
                <div className="bg-muted p-3 rounded-lg"><p className="font-semibold">Original Size</p><p>{formatBytes(dataSummary.fileSize)}</p></div>
                <div className="bg-muted p-3 rounded-lg"><p className="font-semibold">Cleaned Rows</p><p>{dataSummary.cleanedRows}</p></div>
                <div className="bg-muted p-3 rounded-lg"><p className="font-semibold">Imputed Values</p><p>{dataSummary.imputedValues}</p></div>
            </div>
            <div className="overflow-auto max-h-[260px] border rounded-lg">
              <Table>
                <TableHeader>
                  <TableRow>
                    {cleanedData[0].map((header, i) => <TableHead key={i}>{header}</TableHead>)}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {cleanedData.slice(1, 11).map((row, i) => (
                    <TableRow key={i}>
                      {row.map((cell, j) => <TableCell key={j}>{cell}</TableCell>)}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
            {cleanedData.length > 11 && <p className="text-sm text-muted-foreground text-center mt-2">Showing first 10 rows of {cleanedData.length-1} total rows.</p>}
          </div>
        );
    }
  };


  return (
    <div className="flex flex-col min-h-screen bg-background font-body text-foreground">
      <header className="sticky top-0 z-10 flex items-center justify-between h-16 px-4 md:px-8 border-b bg-background/80 backdrop-blur-sm">
        <AgriSecureLogo />
        <Button variant="outline" size="sm" onClick={() => window.location.reload()}>
          Start Over
        </Button>
      </header>

      <main className="flex-1 p-4 sm:p-6 md:p-8">
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 max-w-7xl mx-auto">
          {/* Main Workflow Column */}
          <div className="lg:col-span-2 flex flex-col gap-6">
            {/* Step 1: Upload */}
            <Card className="flex-grow">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <UploadCloud className="text-primary" />
                  1. Upload Dataset
                </CardTitle>
                <CardDescription>
                  Upload your agricultural IoT dataset in .csv format.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div
                  className="flex flex-col items-center justify-center p-6 border-2 border-dashed rounded-lg cursor-pointer hover:border-primary hover:bg-accent/10 transition-colors"
                  onClick={() => fileInputRef.current?.click()}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    handleFileUpload(e.dataTransfer.files[0]);
                  }}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    className="hidden"
                    accept=".csv"
                    onChange={(e) => handleFileUpload(e.target.files ? e.target.files[0] : null)}
                  />
                  <Files className="w-12 h-12 text-muted-foreground" />
                  <p className="mt-2 text-sm text-center">
                    {file ? `Selected: ${file.name}` : "Click or drag & drop a .csv file"}
                  </p>
                </div>
              </CardContent>
            </Card>

            {/* Step 2: Keys & Encryption */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <KeyRound className="text-primary" />
                  2. Generate Keys & Encrypt
                </CardTitle>
                <CardDescription>
                  Generate a key and encrypt your cleaned dataset.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <Button onClick={handleGenerateKey} disabled={!cleanedData || isLoading} className="w-full">
                  <KeyRound className="mr-2 h-4 w-4" />
                  Generate Symmetric Key
                </Button>
                {generatedKey && (
                    <div className="space-y-2">
                      <Label htmlFor="encryption-key">Generated Key (for this session)</Label>
                      <div className="flex gap-2">
                        <pre className="font-code text-sm p-2 bg-muted rounded-md w-full overflow-x-auto"><code>{generatedKey}</code></pre>
                        <Button variant="outline" size="icon" onClick={() => handleCopyKey(generatedKey)}>
                            <Copy className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                )}
                 <div className="space-y-2">
                    <Label htmlFor="encryption-key-input">Encryption Key</Label>
                    <Input id="encryption-key-input" placeholder="Enter key to encrypt" value={encryptionInputKey} onChange={(e) => setEncryptionInputKey(e.target.value)} disabled={!cleanedData || isLoading || !generatedKey} />
                </div>
              </CardContent>
              <CardFooter>
                  <Button onClick={handleEncryption} disabled={!cleanedData || isLoading || !generatedKey} className="w-full">
                    <Lock className="mr-2 h-4 w-4" /> Encrypt Data
                  </Button>
              </CardFooter>
            </Card>
            
            {/* Step 3: Decryption */}
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2"><Unlock className="text-primary"/>3. Decrypt Data</CardTitle>
                    <CardDescription>Decrypt the data using the correct key.</CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="space-y-2">
                        <Label htmlFor="decryption-key">Decryption Key</Label>
                        <Input id="decryption-key" placeholder="Enter key to decrypt" value={decryptionInputKey} onChange={(e) => setDecryptionInputKey(e.target.value)} disabled={!encryptedObject || isLoading} />
                    </div>
                </CardContent>
                <CardFooter>
                    <Button onClick={handleDecryption} disabled={!encryptedObject || isLoading} className="w-full">
                        <Unlock className="mr-2 h-4 w-4" /> Decrypt Data
                    </Button>
                </CardFooter>
            </Card>
          </div>

          {/* Data View & Dashboard Column */}
          <div className="lg:col-span-3 flex flex-col gap-6">
            <Card className="min-h-[500px]">
              <CardContent className="p-0">
                {renderCurrentView()}
              </CardContent>
            </Card>

            <Card className="lg:col-span-3">
              <CardHeader>
                <CardTitle>Dashboard</CardTitle>
                <CardDescription>
                  Monitor system activity and performance metrics.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Tabs defaultValue="logs">
                  <TabsList className="grid w-full grid-cols-2">
                    <TabsTrigger value="logs"><List className="mr-2 h-4 w-4" />Activity Log</TabsTrigger>
                    <TabsTrigger value="metrics"><BarChartHorizontal className="mr-2 h-4 w-4" />Performance Metrics</TabsTrigger>
                  </TabsList>
                  <TabsContent value="logs" className="mt-4">
                     <div className="h-80 overflow-y-auto border rounded-md">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead className="w-[180px]">Timestamp</TableHead>
                                    <TableHead className="w-[100px]">Level</TableHead>
                                    <TableHead>Message</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {logs.map((log, i) => (
                                    <TableRow key={i}>
                                        <TableCell className="font-code text-xs">{new Date(log.timestamp).toLocaleTimeString()}</TableCell>
                                        <TableCell>
                                            <Badge variant={log.level === 'FAILURE' ? 'destructive' : 'secondary'}>
                                                {log.level === 'SUCCESS' && <CheckCircle2 className="h-3 w-3 mr-1"/>}
                                                {log.level === 'FAILURE' && <XCircle className="h-3 w-3 mr-1"/>}
                                                {log.level === 'INFO' && <AlertTriangle className="h-3 w-3 mr-1"/>}
                                                {log.level}
                                            </Badge>
                                        </TableCell>
                                        <TableCell className="text-sm">{log.message}</TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                     </div>
                  </TabsContent>
                  <TabsContent value="metrics" className="mt-4 space-y-6">
                      <div>
                        <h4 className="font-semibold text-sm mb-2">Data Size Comparison</h4>
                        <div className="h-40">
                          <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={sizeChartData} layout="vertical" margin={{ left: 10 }}>
                                <CartesianGrid strokeDasharray="3 3" />
                                <XAxis type="number" tickFormatter={formatBytes} />
                                <YAxis type="category" dataKey="name" hide />
                                <Tooltip
                                    cursor={{fill: 'hsl(var(--muted))'}}
                                    content={({ active, payload }) => {
                                        if (active && payload && payload.length) {
                                            return <div className="p-2 bg-background border rounded-md shadow-lg text-sm">
                                                <p>{`Original: ${formatBytes(payload[0].value as number)}`}</p>
                                                <p>{`Encrypted: ${formatBytes(payload[1].value as number)}`}</p>
                                            </div>
                                        }
                                        return null
                                    }}
                                />
                                <Bar dataKey="original" name="Original" stackId="a" fill="hsl(var(--secondary))" radius={[4, 0, 0, 4]} />
                                <Bar dataKey="encrypted" name="Encrypted" stackId="a" fill="hsl(var(--primary))" radius={[0, 4, 4, 0]} />
                            </BarChart>
                          </ResponsiveContainer>
                        </div>
                      </div>
                      <div>
                        <h4 className="font-semibold text-sm mb-2">Crypto Performance</h4>
                        <div className="h-40">
                           <ResponsiveContainer width="100%" height="100%">
                             <BarChart data={performanceChartData}>
                                <CartesianGrid strokeDasharray="3 3" />
                                <XAxis dataKey="name" hide/>
                                <YAxis label={{ value: 'ms', angle: -90, position: 'insideLeft' }} />
                                <Tooltip cursor={{fill: 'hsl(var(--muted))'}} contentStyle={{background: 'hsl(var(--background))'}}/>
                                <Bar dataKey="encryptionTime" name="Encryption" fill="hsl(var(--accent))" radius={[4, 4, 0, 0]} />
                                <Bar dataKey="decryptionTime" name="Decryption" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]}/>
                             </BarChart>
                           </ResponsiveContainer>
                        </div>
                      </div>
                  </TabsContent>
                </Tabs>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </div>
  );
}
