import { useState } from "react";
import { Shield, Mail, Key, Download, Upload, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { encryptWithPassword, decryptWithPassword, exportIdentity, parseIdentityExport, type IdentityExport } from "@/lib/crypto";
import { apiRequest } from "@/lib/queryClient";

interface AccountSetupProps {
  onComplete: (name: string, email?: string) => void;
  onImport: (identity: IdentityExport) => void;
  myPeerId: string;
  publicKey: string;
  privateKey: string;
}

export function AccountSetup({ onComplete, onImport, myPeerId, publicKey, privateKey }: AccountSetupProps) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [recoveryEmail, setRecoveryEmail] = useState("");
  const [recoveryCode, setRecoveryCode] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [generatedCode, setGeneratedCode] = useState("");

  const handleRegister = async () => {
    if (!name || !email || !password) {
      setError("Please fill in all fields");
      return;
    }

    if (password.length < 8) {
      setError("Password must be at least 8 characters");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const encryptedPrivateKey = await encryptWithPassword(privateKey, password);

      await apiRequest('POST', '/api/users/register', {
        id: myPeerId,
        email,
        name,
        publicKey,
        encryptedPrivateKey,
      });

      onComplete(name, email);
    } catch (err: any) {
      setError(err.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  const handleSkipEmail = () => {
    if (!name) {
      setError("Please enter your name");
      return;
    }
    onComplete(name);
  };

  const handleRequestRecovery = async () => {
    if (!recoveryEmail) {
      setError("Please enter your email");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const response: any = await apiRequest('POST', '/api/users/request-recovery', {
        email: recoveryEmail,
      });

      setGeneratedCode(response.code);
    } catch (err: any) {
      setError(err.message || 'Failed to request recovery code');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyRecovery = async () => {
    if (!recoveryEmail || !recoveryCode || !password) {
      setError("Please fill in all fields");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const response: any = await apiRequest('POST', '/api/users/verify-recovery', {
        email: recoveryEmail,
        code: recoveryCode,
      });

      const decryptedPrivateKey = await decryptWithPassword(response.user.encryptedPrivateKey, password);

      const identity: IdentityExport = {
        peerId: response.user.id,
        name: response.user.name,
        email: response.user.email,
        publicKey: response.user.publicKey,
        privateKey: decryptedPrivateKey,
      };

      onImport(identity);
    } catch (err: any) {
      setError(err.message || 'Recovery failed. Check your code and password.');
    } finally {
      setLoading(false);
    }
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const identity = parseIdentityExport(event.target?.result as string);
        onImport(identity);
      } catch {
        setError("Invalid identity file");
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="flex h-screen bg-background items-center justify-center p-8">
      <Card className="max-w-md w-full">
        <CardHeader className="text-center">
          <Shield className="w-16 h-16 text-primary mx-auto mb-4" />
          <CardTitle className="text-2xl">Welcome to CypherChat</CardTitle>
          <CardDescription>
            Secure peer-to-peer messaging on DAWN Black Box
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="register" className="w-full">
            <TabsList className="grid w-full grid-cols-3" data-testid="tabs-account-setup">
              <TabsTrigger value="register" data-testid="tab-register">Register</TabsTrigger>
              <TabsTrigger value="recover" data-testid="tab-recover">Recover</TabsTrigger>
              <TabsTrigger value="import" data-testid="tab-import">Import</TabsTrigger>
            </TabsList>

            <TabsContent value="register" className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">Display Name</Label>
                <Input
                  id="name"
                  placeholder="Enter your name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  data-testid="input-name"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="email">Email (for recovery)</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="your@email.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  data-testid="input-email"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="password">Password (for encryption)</Label>
                <Input
                  id="password"
                  type="password"
                  placeholder="Min. 8 characters"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  data-testid="input-password"
                />
              </div>

              {error && (
                <Alert variant="destructive">
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription data-testid="text-error">{error}</AlertDescription>
                </Alert>
              )}

              <div className="flex gap-2">
                <Button
                  onClick={handleRegister}
                  disabled={loading}
                  className="flex-1"
                  data-testid="button-register"
                >
                  <Mail className="w-4 h-4 mr-2" />
                  Register
                </Button>
                <Button
                  onClick={handleSkipEmail}
                  variant="outline"
                  data-testid="button-skip"
                >
                  Skip
                </Button>
              </div>

              <p className="text-xs text-muted-foreground text-center">
                Email backup lets you recover your identity if you lose your device
              </p>
            </TabsContent>

            <TabsContent value="recover" className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="recovery-email">Email</Label>
                <Input
                  id="recovery-email"
                  type="email"
                  placeholder="your@email.com"
                  value={recoveryEmail}
                  onChange={(e) => setRecoveryEmail(e.target.value)}
                  data-testid="input-recovery-email"
                />
              </div>

              {!generatedCode && (
                <Button
                  onClick={handleRequestRecovery}
                  disabled={loading}
                  className="w-full"
                  data-testid="button-request-code"
                >
                  <Key className="w-4 h-4 mr-2" />
                  Request Recovery Code
                </Button>
              )}

              {generatedCode && (
                <>
                  <Alert>
                    <AlertDescription className="text-center">
                      <p className="font-semibold text-lg" data-testid="text-recovery-code">{generatedCode}</p>
                      <p className="text-xs mt-1">Your recovery code (save this!)</p>
                    </AlertDescription>
                  </Alert>

                  <div className="space-y-2">
                    <Label htmlFor="recovery-code">Enter Code</Label>
                    <Input
                      id="recovery-code"
                      placeholder="6-digit code"
                      value={recoveryCode}
                      onChange={(e) => setRecoveryCode(e.target.value)}
                      data-testid="input-recovery-code"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="recovery-password">Your Password</Label>
                    <Input
                      id="recovery-password"
                      type="password"
                      placeholder="Password you used to register"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      data-testid="input-recovery-password"
                    />
                  </div>

                  <Button
                    onClick={handleVerifyRecovery}
                    disabled={loading}
                    className="w-full"
                    data-testid="button-verify-code"
                  >
                    Recover Identity
                  </Button>
                </>
              )}

              {error && (
                <Alert variant="destructive">
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription data-testid="text-error">{error}</AlertDescription>
                </Alert>
              )}
            </TabsContent>

            <TabsContent value="import" className="space-y-4">
              <div className="text-center space-y-4">
                <p className="text-sm text-muted-foreground">
                  Import your identity from another device
                </p>

                <label htmlFor="import-file">
                  <div className="border-2 border-dashed border-border rounded-lg p-8 cursor-pointer hover-elevate active-elevate-2">
                    <Upload className="w-12 h-12 text-muted-foreground mx-auto mb-2" />
                    <p className="text-sm font-medium">Click to select identity file</p>
                    <p className="text-xs text-muted-foreground mt-1">
                      .json file from identity export
                    </p>
                  </div>
                  <input
                    id="import-file"
                    type="file"
                    accept=".json"
                    className="hidden"
                    onChange={handleImportFile}
                    data-testid="input-import-file"
                  />
                </label>

                {error && (
                  <Alert variant="destructive">
                    <AlertCircle className="h-4 w-4" />
                    <AlertDescription data-testid="text-error">{error}</AlertDescription>
                  </Alert>
                )}
              </div>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
}
