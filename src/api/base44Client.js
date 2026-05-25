import { supabase } from "@/lib/supabase";

// Funções auxiliares originais para manter compatibilidade com o resto do app
async function list(table, filters = {}) {
  let query = supabase.from(table).select("*");
  Object.entries(filters).forEach(([key, value]) => {
    query = query.eq(key, value);
  });
  const { data, error } = await query;
  if (error) {
    console.error(error);
    return [];
  }
  return data || [];
}

async function create(table, payload) {
  const { data, error } = await supabase
    .from(table)
    .insert(payload)
    .select()
    .single();
  if (error) {
    console.error(error);
    return null;
  }
  return data;
}

async function update(table, id, payload) {
  const { data, error } = await supabase
    .from(table)
    .update(payload)
    .eq("id", id)
    .select()
    .single();
  if (error) {
    console.error(error);
    return null;
  }
  return data;
}

async function remove(table, id) {
  const { error } = await supabase
    .from(table)
    .delete()
    .eq("id", id);
  if (error) {
    console.error(error);
    return false;
  }
  return true;
}

// O Objeto principal que a sua aplicação consome
export const base44 = {
  auth: {
    // Busca a sessão atual
    me: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return null;
      
      const { data: profile } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single();
        
      return profile;
    },

    // Faz o Login
    login: async (email, password) => {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) {
        console.error("Erro ao efetuar login:", error.message);
        return null;
      }

      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', data.user.id)
        .single();

      if (profileError) {
        console.error("Erro ao recuperar perfil:", profileError.message);
        return null;
      }

      return profile;
    },

    // Registra um novo usuário
    register: async (name, email, password) => {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
      });

      if (error) {
        return { success: false, error: error.message };
      }

      if (data.user) {
        const { error: profileError } = await supabase
          .from('profiles')
          .insert([
            { 
              id: data.user.id, 
              name: name, 
              email: email 
            }
          ]);

        if (profileError) {
          return { success: false, error: profileError.message };
        }
        
        return { success: true };
      }
      
      return { success: false, error: "Erro desconhecido ao criar conta." };
    },

    // Faz o Logout
    logout: async () => {
      const { error } = await supabase.auth.signOut();
      if (error) {
        console.error("Erro ao efetuar logout:", error.message);
        return false;
      }
      return true;
    }
  },

  // Mantido igual ao seu arquivo original
  entities: {
    Workout: {
      list: async () => list("workouts"),
      filter: async (filters) => list("workouts", filters),
      create: async (payload) => create("workouts", payload),
      update: async (id, payload) => update("workouts", id, payload),
      delete: async (id) => remove("workouts", id)
    },
    FitnessProfile: {
      list: async () => list("fitness_profiles"),
      filter: async (filters) => list("fitness_profiles", filters),
      create: async (payload) => create("fitness_profiles", payload),
      update: async (id, payload) => update("fitness_profiles", id, payload)
    },
    User: {
      list: async () => list("profiles"),
      filter: async (filters) => list("profiles", filters),
      create: async (payload) => create("profiles", payload),
      update: async (id, payload) => update("profiles", id, payload)
    },
    Ranking: {
      list: async () => list("rankings"),
      filter: async (filters) => list("rankings", filters),
      create: async (payload) => create("rankings", payload),
      update: async (id, payload) => update("rankings", id, payload)
    }
  }
};