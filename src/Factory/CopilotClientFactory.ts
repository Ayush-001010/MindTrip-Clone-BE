
import { CopilotClient, RuntimeConnection } from "@github/copilot-sdk";
import path from "path";

export default class CopilotClientFactory {
    private static instance: CopilotClient | undefined;

    private constructor() {}

    public static getInstance() {
        if (!CopilotClientFactory.instance) {
            CopilotClientFactory.instance = new CopilotClient({
                connection: RuntimeConnection.forTcp({
                    port: 4321,
                }),
                mode: "empty",
                baseDirectory: path.resolve(process.cwd(), ".copilot-data"),
            });
        }

        return CopilotClientFactory.instance;
    }
}
