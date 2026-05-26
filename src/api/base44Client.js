import { supabase } from "@/lib/supabase";

// Problema 2 Resolvido: Função que sincroniza treinos em cache quando a internet volta
export async function syncOfflineWorkouts() {
  if (!navigator.onLine) return;
  const offlineQueue = JSON.parse(localStorage.getItem('base44_offline_workouts') || '[]');
  if (offlineQueue.length === 0) return;

  const remainingQueue = [];
  for (const payload of offlineQueue) {
    const { error } = await supabase.from('workouts').insert(payload);
    if (error) {
      remainingQueue.push(payload); // Mantém na fila se falhar
    }
  }
  // Atualiza o localStorage apenas com os que voltaram a falhar
  localStorage.setItem('base44_offline_workouts', JSON.stringify(remainingQueue));
}

// Escutar eventos de rede para sincronizar automaticamente
if (typeof window !== 'undefined') {
  window.addEventListener('online', syncOfflineWorkouts);
  setTimeout(syncOfflineWorkouts, 2000); // Tenta no load inicial
}

// Funções auxiliares
async function list(table, filters = {}, orderBy = null, limit = null) {
  let query = supabase.from(table).select("*");
  
  Object.entries(filters).forEach(([key, value]) => { 
    query = query.eq(key, value); 
  });

  // Aplica ordenação se fornecida (ex: "-date" para decrescente)
  if (orderBy) {
    const isDescending = orderBy.startsWith("-");
    const column = isDescending ? orderBy.substring(1) : orderBy;
    query = query.order(column, { ascending: !isDescending });
  }

  // Aplica limite se fornecido
  if (limit) {
    query = query.limit(limit);
  }

  const { data, error } = await query;
  if (error) { console.error(error); return []; }
  return data || [];
}

async function create(table, payload) {
  try {
    // Força erro caso não haja ligação à rede
    if (table === "workouts" && !navigator.onLine) {
      throw new Error("Offline");
    }
    
    const { data, error } = await supabase.from(table).insert(payload).select().single();
    if (error) throw error;
    return data;
  } catch (error) {
    console.error(`Erro ao criar em ${table}:`, error);
    
    // Problema 2 Resolvido: Estratégia de Fallback Offline para Workouts
    if (table === "workouts" && (!navigator.onLine || error.message === "Failed to fetch" || error.message === "Offline")) {
      const offlineQueue = JSON.parse(localStorage.getItem('base44_offline_workouts') || '[]');
      offlineQueue.push(payload);
      localStorage.setItem('base44_offline_workouts', JSON.stringify(offlineQueue));
      console.warn("Treino salvo offline. Será sincronizado quando a rede voltar.");
      return payload; // Retorna o payload simulando sucesso para não quebrar a navegação da UI
    }
    
    return null;
  }
}

async function update(table, id, payload) {
  const { data, error } = await supabase.from(table).update(payload).eq("id", id).select().single();
  if (error) { console.error(error); return null; }
  return data;
}

async function remove(table, id) {
  const { error } = await supabase.from(table).delete().eq("id", id);
  if (error) { console.error(error); return false; }
  return true;
}

export const base44 = {
  auth: {
    me: async () => {
      const { data: { user }, error } = await supabase.auth.getUser();
      if (error || !user) return null;
      
      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single();
        
      // Fallback: Se o usuário existe no Auth mas não no Profile, não trava o app
      if (profileError) {
        return { 
          id: user.id, 
          email: user.email, 
          name: user.user_metadata?.full_name || "Atleta" 
        };
      }
      return profile;
    },

    login: async (email, password) => {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });

      if (error) {
        let msg = error.message;
        if (msg.includes("Invalid login credentials")) msg = "E-mail ou senha incorretos.";
        return { success: false, error: msg };
      }

      let { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', data.user.id)
        .single();

      if (profileError) {
        profile = { id: data.user.id, email: data.user.email, name: data.user.user_metadata?.full_name || "Atleta" };
      }

      return { success: true, profile };
    },

    register: async (name, email, password) => {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { full_name: name } }
      });

      if (error) {
        let msg = error.message;
        if (msg.includes("already registered")) msg = "Este e-mail já está em uso.";
        return { success: false, error: msg };
      }

      if (data.user) {
        // Tenta criar o profile público, mas não trava se der erro
        const { error: profileError } = await supabase
          .from('profiles')
          .insert([{ id: data.user.id, name: name, email: email }]);

        if (profileError) {
          console.warn("Conta criada, mas erro não-impeditivo no banco:", profileError.message);
        }
        
        return { success: true };
      }
      
      return { success: false, error: "Erro desconhecido ao criar conta." };
    },

    logout: async () => {
      const { error } = await supabase.auth.signOut();
      if (error) {
        console.error("Erro ao efetuar logout:", error.message);
        return false;
      }
      return true;
    }
  },

  entities: {
    Workout: {
      list: async () => list("workouts"),
      filter: async (filters, orderBy, limit) => list("workouts", filters, orderBy, limit),
      create: async (payload) => create("workouts", payload),
      update: async (id, payload) => update("workouts", id, payload),
      delete: async (id) => remove("workouts", id)
    },
    FitnessProfile: {
      list: async () => list("fitness_profiles"),
      filter: async (filters, orderBy, limit) => list("fitness_profiles", filters, orderBy, limit),
      create: async (payload) => create("fitness_profiles", payload),
      update: async (id, payload) => update("fitness_profiles", id, payload)
    },
    User: {
      list: async () => list("profiles"),
      filter: async (filters, orderBy, limit) => list("profiles", filters, orderBy, limit),
      create: async (payload) => create("profiles", payload),
      update: async (id, payload) => update("profiles", id, payload)
    },
    Ranking: {
      list: async () => list("rankings"),
      filter: async (filters, orderBy, limit) => list("rankings", filters, orderBy, limit),
      create: async (payload) => create("rankings", payload),
      update: async (id, payload) => update("rankings", id, payload)
    }
  }
};