import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Download, Palette, Layout as LayoutIcon, Frame, MonitorPlay } from "lucide-react";
import { Input } from "@/components/ui/input";
import {
  CardLayout,
  BorderStyle,
  ExportFormat,
  COLOR_SCHEMES,
  BORDER_STYLES,
  LAYOUT_OPTIONS,
  SCHEME_CATEGORIES,
  CardDesignPreferences
} from "@/types/cardDesigns";

interface CardDesignSelectorProps {
  onConfirm: (preferences: CardDesignPreferences) => void;
  onChange?: (preferences: CardDesignPreferences) => void;
  loading?: boolean;
}

export function CardDesignSelector({ onConfirm, onChange, loading }: CardDesignSelectorProps) {
  const [layout, setLayout] = useState<CardLayout>("contemporary");
  const [colorScheme, setColorScheme] = useState("neon_cyberpunk");
  const [borderStyle, setBorderStyle] = useState<BorderStyle>("ornamental");
  const [exportFormat, setExportFormat] = useState<ExportFormat>("pdf");
  const [borderColorOverride, setBorderColorOverride] = useState("");

  useEffect(() => {
    if (onChange) {
      onChange({ layout, colorScheme, borderStyle, exportFormat, borderColorOverride });
    }
  }, [layout, colorScheme, borderStyle, exportFormat, borderColorOverride, onChange]);

  const currentColors = COLOR_SCHEMES[colorScheme] || COLOR_SCHEMES["purple"];
  const currentBorder = BORDER_STYLES[borderStyle];

  const handleConfirm = () => {
    onConfirm({
      layout,
      colorScheme,
      borderStyle,
      exportFormat,
      borderColorOverride
    });
  };

  return (
    <Card className="flex flex-col h-full w-full max-w-xl border-l border-r-0 border-t-0 border-b-0 shadow-none sm:border rounded-none sm:rounded-xl bg-white/50 backdrop-blur" style={{ minHeight: "650px" }}>
      <CardHeader className="pb-4">
        <CardTitle className="flex items-center gap-2">
          <MonitorPlay className="h-5 w-5 text-emerald-600" />
          Customize Your Card
        </CardTitle>
        <CardDescription>
          Live preview updates as you design
        </CardDescription>
      </CardHeader>
      
      <CardContent className="flex-1 flex flex-col p-4 pt-0">
        {/* Tabs */}
        <Tabs defaultValue="layout" className="flex-1 overflow-hidden flex flex-col">
          <TabsList className="grid w-full grid-cols-5 overflow-x-auto">
            <TabsTrigger value="layout" className="flex items-center gap-1">
              <LayoutIcon className="h-4 w-4" />
              <span className="hidden sm:inline">Layout</span>
            </TabsTrigger>
            <TabsTrigger value="colors" className="flex items-center gap-1">
              <Palette className="h-4 w-4" />
              <span className="hidden sm:inline">Colors</span>
            </TabsTrigger>
            <TabsTrigger value="borders" className="flex items-center gap-1">
              <Frame className="h-4 w-4" />
              <span className="hidden sm:inline">Borders</span>
            </TabsTrigger>
            <TabsTrigger value="format" className="flex items-center gap-1">
              <Download className="h-4 w-4" />
              <span className="hidden sm:inline">Export</span>
            </TabsTrigger>
            <TabsTrigger value="preview" className="flex items-center gap-1">
              <span>👁️</span>
              <span className="hidden sm:inline">Preview</span>
            </TabsTrigger>
          </TabsList>

          {/* Layout Tab */}
          <TabsContent value="layout" className="flex-1 overflow-y-auto p-4">
            <div className="space-y-4">
              <p className="text-sm font-semibold text-slate-700">Choose card layout style</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {Object.entries(LAYOUT_OPTIONS).map(([key, option]) => (
                  <button
                    key={key}
                    onClick={() => setLayout(key as CardLayout)}
                    className={`relative p-4 rounded-lg border-2 text-left transition-all ${
                      layout === key
                        ? "border-emerald-500 bg-emerald-50"
                        : "border-slate-200 hover:border-slate-400 bg-white"
                    }`}
                  >
                    <div className="text-2xl mb-2">{option.icon}</div>
                    <p className="font-semibold text-slate-900">{option.label}</p>
                    <p className="text-xs text-slate-600 mt-1">{option.description}</p>
                    {layout === key && (
                      <Badge className="absolute top-2 right-2 bg-emerald-600">Selected</Badge>
                    )}
                  </button>
                ))}
              </div>
            </div>
          </TabsContent>

          {/* Colors Tab */}
          <TabsContent value="colors" className="flex-1 overflow-y-auto p-4">
            <div className="space-y-6">
              {Object.entries(SCHEME_CATEGORIES).map(([catKey, category]) => {
                const borderColor = catKey === "girls" ? "border-pink-300"
                  : catKey === "boys" ? "border-cyan-300" : "border-amber-300";
                const bgColor = catKey === "girls" ? "bg-pink-50"
                  : catKey === "boys" ? "bg-cyan-50" : "bg-amber-50";
                const textColor = catKey === "girls" ? "text-pink-700"
                  : catKey === "boys" ? "text-cyan-700" : "text-amber-700";
                const ringColor = catKey === "girls" ? "ring-pink-300"
                  : catKey === "boys" ? "ring-cyan-300" : "ring-amber-300";
                const selectedBorder = catKey === "girls" ? "border-pink-500"
                  : catKey === "boys" ? "border-cyan-500" : "border-amber-500";

                return (
                  <div key={catKey}>
                    {/* Category Header */}
                    <div className={`flex items-center gap-3 mb-3 p-3 rounded-xl border ${borderColor} ${bgColor}`}>
                      <span className="text-2xl">{category.emoji}</span>
                      <div>
                        <p className={`font-bold text-sm ${textColor}`}>{category.label}</p>
                        <p className="text-[11px] text-slate-500">{category.description}</p>
                      </div>
                    </div>

                    {/* Color Cards */}
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {category.schemes.map((schemeKey) => {
                        const scheme = COLOR_SCHEMES[schemeKey];
                        if (!scheme) return null;
                        const gradient = `linear-gradient(135deg, ${scheme.primaryGradient[0].color}, ${scheme.primaryGradient[scheme.primaryGradient.length - 1].color})`;
                        const isSelected = colorScheme === schemeKey;

                        return (
                          <button
                            key={schemeKey}
                            onClick={() => setColorScheme(schemeKey)}
                            className={`relative p-3 rounded-lg border-2 text-left transition-all ${
                              isSelected
                                ? `${selectedBorder} ring-2 ${ringColor}`
                                : "border-slate-200 hover:border-slate-300"
                            }`}
                          >
                            <div
                              className="h-14 w-full rounded-md mb-2 shadow-inner"
                              style={{ background: gradient }}
                            >
                              {/* Accent dot */}
                              <div className="flex justify-end p-1.5">
                                <div
                                  className="w-4 h-4 rounded-full border-2 border-white/50 shadow-sm"
                                  style={{ backgroundColor: scheme.accentColor }}
                                />
                              </div>
                            </div>
                            <p className="font-semibold text-xs text-slate-900 truncate">{scheme.label}</p>
                            <div className="mt-1.5 flex gap-1">
                              {scheme.primaryGradient.slice(0, 3).map((stop, i) => (
                                <div
                                  key={i}
                                  className="w-4 h-4 rounded-full border border-slate-200"
                                  style={{ backgroundColor: stop.color }}
                                />
                              ))}
                              {scheme.secondaryGradient && scheme.secondaryGradient.slice(0, 1).map((stop, i) => (
                                <div
                                  key={`sec-${i}`}
                                  className="w-4 h-4 rounded-full border border-slate-200"
                                  style={{ backgroundColor: stop.color }}
                                />
                              ))}
                            </div>
                            {isSelected && (
                              <Badge className={`absolute top-1.5 right-1.5 text-[9px] px-1.5 py-0.5 ${
                                catKey === "girls" ? "bg-pink-600" : catKey === "boys" ? "bg-cyan-600" : "bg-amber-600"
                              }`}>✓</Badge>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </TabsContent>

          {/* Borders Tab */}
          <TabsContent value="borders" className="flex-1 overflow-y-auto p-4">
            <div className="space-y-4">
              <p className="text-sm font-semibold text-slate-700">Choose border style</p>
              <div className="flex flex-col gap-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {Object.entries(BORDER_STYLES).map(([key, style]) => (
                    <button
                      key={key}
                      onClick={() => setBorderStyle(key as BorderStyle)}
                      className={`relative p-4 rounded-lg border-2 text-left transition-all ${
                        borderStyle === key
                          ? "border-emerald-500 ring-2 ring-emerald-200"
                          : "border-slate-200 hover:border-slate-400"
                      }`}
                    >
                      {/* Border Preview */}
                      <div
                        className="h-20 w-full rounded mb-3 bg-gradient-to-br from-slate-100 to-slate-50 flex items-center justify-center"
                        style={{
                          border: `${style.width}px ${style.pattern} ${borderColorOverride || currentColors.accentColor}`,
                          borderRadius: `${style.radius}px`
                        }}
                      >
                        <span className="text-xs text-slate-500">Preview</span>
                      </div>
                      <p className="font-semibold text-slate-900">{style.label}</p>
                      <p className="text-xs text-slate-600 mt-1">
                        {style.width > 0 ? `${style.width}px ${style.pattern}` : "No border"}
                      </p>
                      {borderStyle === key && (
                        <Badge className="absolute top-2 right-2 bg-emerald-600">Selected</Badge>
                      )}
                    </button>
                  ))}
                </div>

                <div className="mt-4 p-4 border border-slate-200 rounded-lg bg-slate-50">
                  <label className="text-sm font-semibold text-slate-700 block mb-2">Custom Border Color (Optional)</label>
                  <div className="flex gap-2 items-center">
                    <Input 
                      type="color" 
                      value={borderColorOverride || "#000000"} 
                      onChange={(e) => setBorderColorOverride(e.target.value)}
                      className="w-16 h-10 p-1 cursor-pointer"
                    />
                    <Input 
                      type="text" 
                      placeholder="e.g. #ff0000 or rgba(255,0,0,0.5)" 
                      value={borderColorOverride} 
                      onChange={(e) => setBorderColorOverride(e.target.value)}
                      className="flex-1"
                    />
                    <Button variant="outline" onClick={() => setBorderColorOverride("")}>Clear</Button>
                  </div>
                  <p className="text-xs text-slate-500 mt-2">Leave blank to use the color scheme's default accent color.</p>
                </div>
              </div>
            </div>
          </TabsContent>

          {/* Export Format Tab */}
          <TabsContent value="format" className="flex-1 overflow-y-auto p-4">
            <div className="space-y-4">
              <p className="text-sm font-semibold text-slate-700">Choose export format</p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {["pdf", "png", "jpeg"].map((format) => (
                  <button
                    key={format}
                    onClick={() => setExportFormat(format as ExportFormat)}
                    className={`p-6 rounded-lg border-2 text-center transition-all ${
                      exportFormat === format
                        ? "border-emerald-500 bg-emerald-50"
                        : "border-slate-200 hover:border-slate-400 bg-white"
                    }`}
                  >
                    <div className="text-3xl mb-2">
                      {format === "pdf" ? "📄" : format === "png" ? "🖼️" : "🎨"}
                    </div>
                    <p className="font-semibold text-slate-900 uppercase">{format}</p>
                    <p className="text-xs text-slate-600 mt-2">
                      {format === "pdf"
                        ? "High quality document"
                        : format === "png"
                        ? "Transparent background"
                        : "Compressed image"}
                    </p>
                    {exportFormat === format && (
                      <Badge className="absolute top-2 right-2 bg-emerald-600">Selected</Badge>
                    )}
                  </button>
                ))}
              </div>
            </div>
          </TabsContent>

          {/* Preview Tab */}
          <TabsContent value="preview" className="flex-1 overflow-y-auto p-4">
            <div className="space-y-4">
              <p className="text-sm font-semibold text-slate-700">Design Summary</p>

              <div className="grid grid-cols-2 gap-4 p-4 bg-slate-50 rounded-lg">
                <div>
                  <p className="text-xs text-slate-600 font-semibold mb-1">LAYOUT</p>
                  <p className="text-sm font-bold text-slate-900">
                    {LAYOUT_OPTIONS[layout].label}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-600 font-semibold mb-1">COLOR SCHEME</p>
                  <p className="text-sm font-bold text-slate-900">
                    {COLOR_SCHEMES[colorScheme].label}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-600 font-semibold mb-1">BORDER STYLE</p>
                  <p className="text-sm font-bold text-slate-900">
                    {BORDER_STYLES[borderStyle].label}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-600 font-semibold mb-1">EXPORT FORMAT</p>
                  <p className="text-sm font-bold text-slate-900 uppercase">
                    {exportFormat}
                  </p>
                </div>
              </div>

              {/* Color Gradient Preview */}
              <div className="space-y-2">
                <p className="text-xs text-slate-600 font-semibold">COLOR GRADIENT PREVIEW</p>
                <div
                  className="h-32 rounded-lg"
                  style={{
                    background: `linear-gradient(135deg, ${currentColors.primaryGradient
                      .map(s => s.color)
                      .join(", ")})`
                  }}
                ></div>
              </div>

              {/* Accent Info */}
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                <p className="text-xs text-blue-900">
                  <strong>Accent Color:</strong> {currentColors.accentColor}
                </p>
                <div className="mt-2 flex gap-2">
                  <div
                    className="w-8 h-8 rounded"
                    style={{ backgroundColor: currentColors.accentColor }}
                  ></div>
                  <div className="text-xs text-blue-900 pt-1">{currentColors.label}</div>
                </div>
              </div>
            </div>
          </TabsContent>
        </Tabs>

        {/* Action Buttons */}
        <div className="flex gap-3 justify-end pt-5 border-t mt-auto">
          <Button
            onClick={handleConfirm}
            disabled={loading}
            className="w-full sm:w-auto bg-emerald-600 hover:bg-emerald-700 text-white font-semibold flex-1"
          >
            {loading ? "Generating..." : "Download Card Ticket"}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
