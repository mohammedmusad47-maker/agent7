import VoiceButton from "@/components/VoiceButton";

const Index = () => {
  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <div className="text-center space-y-8 max-w-2xl">
        <div className="space-y-4">
          <h1 className="text-5xl md:text-6xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
            AI Voice Agent
          </h1>
          <p className="text-lg text-muted-foreground max-w-md mx-auto">
            Click the button below to start a conversation with your AI assistant
          </p>
        </div>
        
        <VoiceButton />
      </div>
    </div>
  );
};

export default Index;
