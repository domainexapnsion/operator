export async function classifyIntent(text) {
    const t = text.toLowerCase();
    
    if (t.includes("study") || t.includes("revision") || t.includes("exam") || t.includes("learn")) return "STUDY";
    if (t.includes("workout") || t.includes("gym") || t.includes("run") || t.includes("nutrition") || t.includes("water") || t.includes("hydrate")) return "BODY";
    if (t.includes("task") || t.includes("todo") || t.includes("schedule") || t.includes("do this")) return "EXECUTION";
    if (t.includes("insight") || t.includes("mood") || t.includes("analyze")) return "INSIGHT";
    if (t.includes("light") || t.includes("room") || t.includes("environment")) return "ENVIRONMENT";
    
    return "DIRECTIVE";
}
