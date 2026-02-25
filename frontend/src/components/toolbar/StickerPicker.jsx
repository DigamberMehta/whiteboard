import React from "react";
import { STICKERS } from "../../constants/tools";

export default function StickerPicker({ selectedSticker, onSelect }) {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-[10px] text-slate-500 uppercase tracking-wider px-1">
        Stickers
      </span>
      <div className="grid grid-cols-5 gap-1 px-1">
        {STICKERS.map((sticker) => (
          <button
            key={sticker}
            onClick={() => onSelect(sticker)}
            className={`w-9 h-9 flex items-center justify-center text-xl rounded-lg border transition-all hover:scale-110 ${
              selectedSticker === sticker
                ? "border-blue-500 bg-blue-500/20"
                : "border-transparent hover:border-slate-600 hover:bg-slate-700/40"
            }`}
            title={sticker}
          >
            {sticker}
          </button>
        ))}
      </div>
    </div>
  );
}
