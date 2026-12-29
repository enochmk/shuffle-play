import Storage from "expo-sqlite/kv-store";
export const read = () => Storage.getItemSync("shuffler-v1");
export const write = (data: string) => Storage.setItemSync("shuffler-v1", data);
