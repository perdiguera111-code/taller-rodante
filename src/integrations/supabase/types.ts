export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      clientes: {
        Row: {
          created_at: string
          direccion: string | null
          dni_cuit: string | null
          email: string | null
          id: string
          nombre: string
          notas: string | null
          taller_id: string
          telefono: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          direccion?: string | null
          dni_cuit?: string | null
          email?: string | null
          id?: string
          nombre: string
          notas?: string | null
          taller_id?: string
          telefono?: string | null
        }
        Update: {
          created_at?: string
          direccion?: string | null
          dni_cuit?: string | null
          email?: string | null
          id?: string
          nombre?: string
          notas?: string | null
          taller_id?: string
          telefono?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "clientes_taller_id_fkey"
            columns: ["taller_id"]
            isOneToOne: false
            referencedRelation: "talleres"
            referencedColumns: ["id"]
          },
        ]
      }
      movimientos_caja: {
        Row: {
          concepto: string
          created_at: string
          fecha: string
          id: string
          medio_pago: string | null
          monto: number
          orden_id: string | null
          taller_id: string
          tipo: string
          usuario_id: string | null
        }
        ComputedFields: never
        Insert: {
          concepto: string
          created_at?: string
          fecha?: string
          id?: string
          medio_pago?: string | null
          monto: number
          orden_id?: string | null
          taller_id?: string
          tipo: string
          usuario_id?: string | null
        }
        Update: {
          concepto?: string
          created_at?: string
          fecha?: string
          id?: string
          medio_pago?: string | null
          monto?: number
          orden_id?: string | null
          taller_id?: string
          tipo?: string
          usuario_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "movimientos_caja_orden_id_fkey"
            columns: ["orden_id"]
            isOneToOne: false
            referencedRelation: "ordenes_trabajo"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "movimientos_caja_taller_id_fkey"
            columns: ["taller_id"]
            isOneToOne: false
            referencedRelation: "talleres"
            referencedColumns: ["id"]
          },
        ]
      }
      orden_items: {
        Row: {
          cantidad: number
          created_at: string
          descripcion: string
          id: string
          orden_id: string
          precio_unitario: number
          producto_id: string | null
          taller_id: string
          tipo: string
        }
        ComputedFields: never
        Insert: {
          cantidad?: number
          created_at?: string
          descripcion: string
          id?: string
          orden_id: string
          precio_unitario?: number
          producto_id?: string | null
          taller_id?: string
          tipo?: string
        }
        Update: {
          cantidad?: number
          created_at?: string
          descripcion?: string
          id?: string
          orden_id?: string
          precio_unitario?: number
          producto_id?: string | null
          taller_id?: string
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "orden_items_orden_id_fkey"
            columns: ["orden_id"]
            isOneToOne: false
            referencedRelation: "ordenes_trabajo"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orden_items_producto_id_fkey"
            columns: ["producto_id"]
            isOneToOne: false
            referencedRelation: "stock_productos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orden_items_taller_id_fkey"
            columns: ["taller_id"]
            isOneToOne: false
            referencedRelation: "talleres"
            referencedColumns: ["id"]
          },
        ]
      }
      ordenes_trabajo: {
        Row: {
          cliente_id: string | null
          created_at: string
          descripcion: string | null
          estado: string
          fecha_entrega: string | null
          fecha_ingreso: string
          id: string
          km_ingreso: number | null
          mecanico_id: string | null
          numero: number
          taller_id: string
          total: number
          vehiculo_id: string | null
        }
        ComputedFields: never
        Insert: {
          cliente_id?: string | null
          created_at?: string
          descripcion?: string | null
          estado?: string
          fecha_entrega?: string | null
          fecha_ingreso?: string
          id?: string
          km_ingreso?: number | null
          mecanico_id?: string | null
          numero?: number
          taller_id?: string
          total?: number
          vehiculo_id?: string | null
        }
        Update: {
          cliente_id?: string | null
          created_at?: string
          descripcion?: string | null
          estado?: string
          fecha_entrega?: string | null
          fecha_ingreso?: string
          id?: string
          km_ingreso?: number | null
          mecanico_id?: string | null
          numero?: number
          taller_id?: string
          total?: number
          vehiculo_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ordenes_trabajo_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ordenes_trabajo_taller_id_fkey"
            columns: ["taller_id"]
            isOneToOne: false
            referencedRelation: "talleres"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ordenes_trabajo_vehiculo_id_fkey"
            columns: ["vehiculo_id"]
            isOneToOne: false
            referencedRelation: "vehiculos"
            referencedColumns: ["id"]
          },
        ]
      }
      perfiles_usuarios: {
        Row: {
          created_at: string
          nombre: string | null
          taller_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          nombre?: string | null
          taller_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          nombre?: string | null
          taller_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "perfiles_usuarios_taller_id_fkey"
            columns: ["taller_id"]
            isOneToOne: false
            referencedRelation: "talleres"
            referencedColumns: ["id"]
          },
        ]
      }
      stock_productos: {
        Row: {
          cantidad: number
          codigo: string | null
          created_at: string
          id: string
          nombre: string
          precio_costo: number
          precio_venta: number
          stock_minimo: number
          taller_id: string
        }
        ComputedFields: never
        Insert: {
          cantidad?: number
          codigo?: string | null
          created_at?: string
          id?: string
          nombre: string
          precio_costo?: number
          precio_venta?: number
          stock_minimo?: number
          taller_id?: string
        }
        Update: {
          cantidad?: number
          codigo?: string | null
          created_at?: string
          id?: string
          nombre?: string
          precio_costo?: number
          precio_venta?: number
          stock_minimo?: number
          taller_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "stock_productos_taller_id_fkey"
            columns: ["taller_id"]
            isOneToOne: false
            referencedRelation: "talleres"
            referencedColumns: ["id"]
          },
        ]
      }
      talleres: {
        Row: {
          creado_por: string
          created_at: string
          direccion: string | null
          id: string
          logo_url: string | null
          nombre: string
          telefono: string | null
        }
        ComputedFields: never
        Insert: {
          creado_por: string
          created_at?: string
          direccion?: string | null
          id?: string
          logo_url?: string | null
          nombre: string
          telefono?: string | null
        }
        Update: {
          creado_por?: string
          created_at?: string
          direccion?: string | null
          id?: string
          logo_url?: string | null
          nombre?: string
          telefono?: string | null
        }
        Relationships: []
      }
      turnos: {
        Row: {
          cliente_id: string | null
          created_at: string
          estado: string
          fecha_hora: string
          id: string
          motivo: string | null
          taller_id: string
          vehiculo_id: string | null
        }
        ComputedFields: never
        Insert: {
          cliente_id?: string | null
          created_at?: string
          estado?: string
          fecha_hora: string
          id?: string
          motivo?: string | null
          taller_id?: string
          vehiculo_id?: string | null
        }
        Update: {
          cliente_id?: string | null
          created_at?: string
          estado?: string
          fecha_hora?: string
          id?: string
          motivo?: string | null
          taller_id?: string
          vehiculo_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "turnos_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "turnos_taller_id_fkey"
            columns: ["taller_id"]
            isOneToOne: false
            referencedRelation: "talleres"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "turnos_vehiculo_id_fkey"
            columns: ["vehiculo_id"]
            isOneToOne: false
            referencedRelation: "vehiculos"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["rol_taller"]
          taller_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["rol_taller"]
          taller_id: string
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["rol_taller"]
          taller_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_roles_taller_id_fkey"
            columns: ["taller_id"]
            isOneToOne: false
            referencedRelation: "talleres"
            referencedColumns: ["id"]
          },
        ]
      }
      vehiculos: {
        Row: {
          anio: number | null
          cliente_id: string | null
          color: string | null
          created_at: string
          id: string
          km: number | null
          marca: string | null
          modelo: string | null
          patente: string
          qr_token: string
          taller_id: string
          vin: string | null
        }
        ComputedFields: never
        Insert: {
          anio?: number | null
          cliente_id?: string | null
          color?: string | null
          created_at?: string
          id?: string
          km?: number | null
          marca?: string | null
          modelo?: string | null
          patente: string
          qr_token?: string
          taller_id?: string
          vin?: string | null
        }
        Update: {
          anio?: number | null
          cliente_id?: string | null
          color?: string | null
          created_at?: string
          id?: string
          km?: number | null
          marca?: string | null
          modelo?: string | null
          patente?: string
          qr_token?: string
          taller_id?: string
          vin?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "vehiculos_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vehiculos_taller_id_fkey"
            columns: ["taller_id"]
            isOneToOne: false
            referencedRelation: "talleres"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      crear_taller: {
        Args: {
          _direccion: string
          _logo_url: string
          _nombre: string
          _telefono: string
        }
        Returns: string
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["rol_taller"]
          _taller_id: string
          _user_id: string
        }
        Returns: boolean
      }
      historial_publico: { Args: { _token: string }; Returns: Json }
      mi_taller_id: { Args: Record<PropertyKey, never>; Returns: string }
    }
    Enums: {
      rol_taller: "dueno" | "mecanico"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      rol_taller: ["dueno", "mecanico"],
    },
  },
} as const
