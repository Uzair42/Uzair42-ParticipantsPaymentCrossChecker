import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Check, Download } from "lucide-react";

type TemplateName = "emerald" | "royal-blue" | "crimson" | "monochrome" | "purple";

interface TemplateOption {
  name: TemplateName;
  label: string;
  description: string;
  colors: {
    bg1: string;
    bg2: string;
    accent: string;
    text: string;
  };
}

const TEMPLATES: TemplateOption[] = [
  {
    name: "emerald",
    label: "Emerald Elite",
    description: "Fresh emerald with golden accents",
    colors: {
      bg1: "#1a1a1a",
      bg2: "#1e5b44",
      accent: "#fbbf24",
      text: "#ffffff"
    }
  },
  {
    name: "royal-blue",
    label: "Royal Blue",
    description: "Premium blue with purple gradient",
    colors: {
      bg1: "#0f172a",
      bg2: "#2563eb",
      accent: "#60a5fa",
      text: "#ffffff"
    }
  },
  {
    name: "crimson",
    label: "Crimson Luxe",
    description: "Bold crimson with orange highlights",
    colors: {
      bg1: "#1f1017",
      bg2: "#dc2626",
      accent: "#f87171",
      text: "#ffffff"
    }
  },
  {
    name: "monochrome",
    label: "Monochrome",
    description: "Sleek black and white minimalist",
    colors: {
      bg1: "#0a0a0a",
      bg2: "#1f1f1f",
      accent: "#d4d4d8",
      text: "#ffffff"
    }
  },
  {
    name: "purple",
    label: "Purple Royale",
    description: "Royal purple with pink gradient",
    colors: {
      bg1: "#1e1b4b",
      bg2: "#a855f7",
      accent: "#d8b4fe",
      text: "#ffffff"
    }
  }
];

interface TemplateSelectorProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSelect: (template: TemplateName) => void;
  loading?: boolean;
}

export function TemplateSelector({ open, onOpenChange, onSelect, loading }: TemplateSelectorProps) {
  const [selectedTemplate, setSelectedTemplate] = useState<TemplateName>("emerald");

  const handleConfirm = () => {
    onSelect(selectedTemplate);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Choose Card Template</DialogTitle>
          <DialogDescription>
            Select a design style for your invitation card. You'll see a preview of each template.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* Template Gallery */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {TEMPLATES.map((template) => (
              <button
                key={template.name}
                onClick={() => setSelectedTemplate(template.name)}
                className={`relative rounded-xl overflow-hidden border-2 transition-all p-0 text-left group ${
                  selectedTemplate === template.name
                    ? "border-emerald-500 ring-2 ring-emerald-200"
                    : "border-slate-200 hover:border-slate-400"
                }`}
              >
                {/* Template Preview Card */}
                <div
                  className="h-40 w-full relative overflow-hidden"
                  style={{
                    background: `linear-gradient(135deg, ${template.colors.bg1}, ${template.colors.bg2})`
                  }}
                >
                  {/* Decorative Elements */}
                  <div className="absolute inset-0 opacity-20" style={{
                    background: `linear-gradient(45deg, ${template.colors.accent}40, transparent)`
                  }}></div>

                  {/* Corner Accents */}
                  <div className="absolute top-2 left-2 w-3 h-3 border-t-2 border-l-2" style={{
                    borderColor: template.colors.accent
                  }}></div>
                  <div className="absolute top-2 right-2 w-3 h-3 border-t-2 border-r-2" style={{
                    borderColor: template.colors.accent
                  }}></div>
                  <div className="absolute bottom-2 left-2 w-3 h-3 border-b-2 border-l-2" style={{
                    borderColor: template.colors.accent
                  }}></div>
                  <div className="absolute bottom-2 right-2 w-3 h-3 border-b-2 border-r-2" style={{
                    borderColor: template.colors.accent
                  }}></div>

                  {/* Content Preview */}
                  <div className="h-full flex flex-col items-center justify-center p-4 relative z-10">
                    <div className="text-center">
                      <p className="text-[10px] font-bold text-white/70 uppercase tracking-wide mb-1">
                        {template.label}
                      </p>
                      <div className="flex items-center justify-center gap-1 mb-2">
                        <div className="h-0.5 w-4" style={{
                          background: template.colors.accent,
                          opacity: 0.6
                        }}></div>
                        <div className="w-2 h-2 rounded-full" style={{
                          background: template.colors.accent
                        }}></div>
                        <div className="h-0.5 w-4" style={{
                          background: template.colors.accent,
                          opacity: 0.6
                        }}></div>
                      </div>
                      <p className="text-xs font-semibold text-white/90">Official Invitation</p>
                    </div>
                  </div>
                </div>

                {/* Label and Selection */}
                <div className="p-3 bg-white">
                  <p className="font-semibold text-slate-900 text-sm">{template.label}</p>
                  <p className="text-xs text-slate-600">{template.description}</p>

                  {/* Color Dots */}
                  <div className="mt-2 flex items-center gap-1.5">
                    <div className="w-2.5 h-2.5 rounded-full border border-slate-300" style={{
                      backgroundColor: template.colors.bg1
                    }}></div>
                    <div className="w-2.5 h-2.5 rounded-full border border-slate-300" style={{
                      backgroundColor: template.colors.bg2
                    }}></div>
                    <div className="w-2.5 h-2.5 rounded-full border border-slate-300" style={{
                      backgroundColor: template.colors.accent
                    }}></div>
                  </div>
                </div>

                {/* Selection Badge */}
                {selectedTemplate === template.name && (
                  <div className="absolute top-2 right-2 bg-emerald-500 rounded-full p-1.5 z-20">
                    <Check className="h-4 w-4 text-white" />
                  </div>
                )}
              </button>
            ))}
          </div>

          {/* Action Buttons */}
          <div className="flex gap-3 justify-end pt-4 border-t">
            <Button
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={loading}
            >
              Cancel
            </Button>
            <Button
              onClick={handleConfirm}
              disabled={loading}
              className="bg-emerald-600 hover:bg-emerald-700 text-white"
            >
              {loading ? (
                <>
                  <div className="animate-spin mr-2">⏳</div>
                  Downloading...
                </>
              ) : (
                <>
                  <Download className="mr-2 h-4 w-4" />
                  Download with Template
                </>
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
