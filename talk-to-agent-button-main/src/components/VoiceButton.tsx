import { useConversation } from "@elevenlabs/react";
import { Mic, MicOff, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

const VoiceButton = () => {
  const { toast } = useToast();
  const [hasPermission, setHasPermission] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  
  const conversation = useConversation({
    clientTools: {
      save_user_profile: async (parameters: { phone_number: string; name: string }) => {
        try {
          const { data: existing } = await supabase
            .from('user_profiles')
            .select('*')
            .eq('phone_number', parameters.phone_number)
            .maybeSingle();

          if (existing) {
            const { error } = await supabase
              .from('user_profiles')
              .update({ name: parameters.name })
              .eq('phone_number', parameters.phone_number);
            
            if (error) throw error;
            return `تم تحديث الملف الشخصي لـ ${parameters.name}`;
          } else {
            const { error } = await supabase
              .from('user_profiles')
              .insert({ phone_number: parameters.phone_number, name: parameters.name });
            
            if (error) throw error;
            return `تم إنشاء ملف شخصي لـ ${parameters.name}`;
          }
        } catch (error) {
          console.error('Error saving profile:', error);
          return 'عذراً، فشل حفظ الملف الشخصي';
        }
      },
      get_user_profile: async (parameters: { phone_number: string }) => {
        try {
          const { data, error } = await supabase
            .from('user_profiles')
            .select('*')
            .eq('phone_number', parameters.phone_number)
            .maybeSingle();
          
          if (error) throw error;
          if (!data) return 'لم يتم العثور على ملف شخصي لهذا الرقم';
          
          return `تم العثور على الملف الشخصي: ${data.name}`;
        } catch (error) {
          console.error('Error fetching profile:', error);
          return 'فشل استرجاع الملف الشخصي';
        }
      },
      save_order: async (parameters: { phone_number: string; order_details: string }) => {
        try {
          const { data: profile } = await supabase
            .from('user_profiles')
            .select('id')
            .eq('phone_number', parameters.phone_number)
            .maybeSingle();
          
          if (!profile) return 'لم يتم العثور على ملف شخصي للمستخدم. الرجاء حفظ الملف الشخصي أولاً.';
          
          const { error } = await supabase
            .from('orders')
            .insert({ 
              user_profile_id: profile.id, 
              order_details: parameters.order_details 
            });
          
          if (error) throw error;
          return `تم حفظ الطلب: ${parameters.order_details}`;
        } catch (error) {
          console.error('Error saving order:', error);
          return 'فشل حفظ الطلب';
        }
      },
      get_order_history: async (parameters: { phone_number: string }) => {
        try {
          const { data: profile } = await supabase
            .from('user_profiles')
            .select('id')
            .eq('phone_number', parameters.phone_number)
            .maybeSingle();
          
          if (!profile) return 'لم يتم العثور على ملف شخصي لهذا الرقم';
          
          const { data: orders, error } = await supabase
            .from('orders')
            .select('*')
            .eq('user_profile_id', profile.id)
            .order('order_date', { ascending: false });
          
          if (error) throw error;
          if (!orders || orders.length === 0) return 'لا توجد طلبات سابقة';
          
          const orderList = orders.map((order: any, index: number) => 
            `الطلب ${index + 1}: ${order.order_details} بتاريخ ${new Date(order.order_date).toLocaleDateString('ar-SA')}`
          ).join('، ');
          
          return `الطلبات السابقة: ${orderList}`;
        } catch (error) {
          console.error('Error fetching orders:', error);
          return 'فشل استرجاع سجل الطلبات';
        }
      },
      search_orders: async (parameters: { search_term: string }) => {
        try {
          const { data: orders, error } = await supabase
            .from('orders')
            .select('order_details, order_date')
            .ilike('order_details', `%${parameters.search_term}%`)
            .order('order_date', { ascending: false })
            .limit(10);
          
          if (error) throw error;
          if (!orders || orders.length === 0) {
            return `لم يتم العثور على أي طلبات تحتوي على "${parameters.search_term}"`;
          }
          
          const resultsList = orders.map((order: any, index: number) => 
            `النتيجة ${index + 1}: ${order.order_details} بتاريخ ${new Date(order.order_date).toLocaleDateString('ar-SA')}`
          ).join('، ');
          
          return `وجدت ${orders.length} نتيجة للبحث عن "${parameters.search_term}": ${resultsList}`;
        } catch (error) {
          console.error('Error searching orders:', error);
          return 'فشل البحث في الطلبات';
        }
      },
    },
    onConnect: () => {
      setIsConnecting(false);
      toast({
        title: "Connected",
        description: "You can now talk to the AI agent",
      });
    },
    onDisconnect: () => {
      toast({
        title: "Disconnected",
        description: "Conversation ended",
      });
    },
    onError: (error) => {
      setIsConnecting(false);
      const errorMessage = typeof error === 'string' 
        ? error 
        : (error as any)?.message || 'Connection error';
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      });
    },
  });

  const { status, isSpeaking } = conversation;

  const requestMicrophonePermission = async () => {
    try {
      await navigator.mediaDevices.getUserMedia({ audio: true });
      setHasPermission(true);
    } catch (error) {
      toast({
        title: "Microphone Access Denied",
        description: "Please allow microphone access to talk with the AI",
        variant: "destructive",
      });
    }
  };

  const startConversation = async () => {
    if (!hasPermission) {
      await requestMicrophonePermission();
      return;
    }

    setIsConnecting(true);
    try {
      await conversation.startSession({
        agentId: "agent_01jy1avj0cemdrpjhxpmjf0b2e",
        connectionType: "webrtc",
      });
    } catch (error) {
      setIsConnecting(false);
      toast({
        title: "Connection Failed",
        description: "Could not connect to the AI agent",
        variant: "destructive",
      });
    }
  };

  const endConversation = async () => {
    await conversation.endSession();
  };

  useEffect(() => {
    navigator.mediaDevices.getUserMedia({ audio: true })
      .then(() => setHasPermission(true))
      .catch(() => setHasPermission(false));
  }, []);

  const isActive = status === "connected";
  const showLoader = isConnecting || (status === "connected" && !isSpeaking && isActive);

  return (
    <div className="flex flex-col items-center gap-6">
      {/* Visual indicator when speaking */}
      {isSpeaking && (
        <div className="relative">
          <div className="absolute inset-0 bg-accent/20 rounded-full animate-wave" 
               style={{ width: '200px', height: '200px', margin: 'auto' }} />
          <div className="absolute inset-0 bg-accent/10 rounded-full animate-wave" 
               style={{ width: '240px', height: '240px', margin: 'auto', animationDelay: '0.2s' }} />
          <div className="absolute inset-0 bg-accent/5 rounded-full animate-wave" 
               style={{ width: '280px', height: '280px', margin: 'auto', animationDelay: '0.4s' }} />
        </div>
      )}

      {/* Main conversation button */}
      <div className="relative z-10">
        <Button
          size="lg"
          onClick={isActive ? endConversation : startConversation}
          disabled={isConnecting}
          className={`
            relative w-32 h-32 rounded-full text-lg font-semibold
            transition-all duration-300 ease-out
            ${isActive 
              ? 'bg-destructive hover:bg-destructive/90' 
              : 'bg-gradient-to-br from-primary to-accent hover:scale-105'
            }
            ${isSpeaking ? 'animate-pulse-glow' : ''}
            ${!isActive && !isConnecting ? 'shadow-lg hover:shadow-xl' : ''}
          `}
        >
          {isConnecting ? (
            <Loader2 className="w-12 h-12 animate-spin" />
          ) : isActive ? (
            <MicOff className="w-12 h-12" />
          ) : (
            <Mic className="w-12 h-12" />
          )}
        </Button>
      </div>

      {/* Status text */}
      <div className="text-center space-y-2">
        <p className="text-xl font-semibold">
          {isConnecting ? "Connecting..." : 
           isActive ? (isSpeaking ? "AI is speaking..." : "Listening...") : 
           "Start Conversation"}
        </p>
        {!hasPermission && !isActive && (
          <p className="text-sm text-muted-foreground">
            Microphone access required
          </p>
        )}
      </div>
    </div>
  );
};

export default VoiceButton;
